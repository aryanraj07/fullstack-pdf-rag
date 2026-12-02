import json
from datetime import datetime, timezone
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

from langchain_core.messages import AIMessageChunk

from app.services.chat_service import ChatService


async def test_stream_failure_persists_partial_answer():
    user_id, conversation_id, document_id = uuid4(), uuid4(), uuid4()
    conversation = SimpleNamespace(id=conversation_id, document_id=document_id)
    db = AsyncMock()
    commits_when_emitted = []

    async def stream_question(state, *, config):
        assert state["document_id"] == str(document_id)
        assert state["user_id"] == str(user_id)
        assert config["configurable"]["thread_id"] == f"conversation:{conversation_id}"
        yield "messages", (AIMessageChunk(content="Partial answer"), {
            "langgraph_node": "generate_answer",
        })
        raise RuntimeError("Provider interrupted the stream")

    service = ChatService(db=db, agent=SimpleNamespace(stream_question=stream_question))
    service.conversation_repository.get_by_id = AsyncMock(return_value=conversation)
    service.document_repository.get_by_id = AsyncMock(
        return_value=SimpleNamespace(id=document_id, processing_status="completed")
    )

    def build_message(**fields):
        return SimpleNamespace(id=uuid4(), created_at=datetime.now(timezone.utc), **fields)

    service.message_repository.create = AsyncMock(side_effect=build_message)
    stream = await service.stream_question(
        conversation_id=conversation_id,
        user_id=user_id,
        query="Question about the PDF",
    )
    events = []
    async for frame in stream:
        events.append(json.loads(frame.removeprefix("data: ")))
        commits_when_emitted.append(db.commit.await_count)

    assert [event["type"] for event in events] == ["user_message", "token", "error"]
    assert commits_when_emitted == [1, 1, 2]
    assert events[-1]["message"]["content"] == "Partial answer"
    assert events[-1]["message"]["status"] == "failed"
    service.document_repository.get_by_id.assert_awaited_once_with(
        document_id=document_id, user_id=user_id,
    )
    assert service.message_repository.create.await_count == 2
