import asyncio
import logging

from typing import AsyncIterator
from uuid import UUID
from datetime import datetime, timezone

from fastapi import HTTPException

from sqlalchemy.ext.asyncio import AsyncSession

from langchain_core.messages import AIMessageChunk

from app.repositories.conversation_repository import (
    ConversationRepository,
)

from app.repositories.document_repository import (
    DocumentRepository,
)

from app.repositories.message_repository import (
    MessageRepository,
)

from app.schemas.chat import ChatResponse
from app.schemas.conversation import MessageResponse

from app.utils.thread import get_conversation_thread_id
from app.utils.sse import encode_sse


logger = logging.getLogger(__name__)


class ChatService:

    def __init__(
        self,
        db: AsyncSession,
        agent,
    ):
        self.db = db
        self.agent = agent

        self.conversation_repository = (
            ConversationRepository(db)
        )

        self.document_repository = (
            DocumentRepository(db)
        )

        self.message_repository = (
            MessageRepository(db)
        )

    # ----------------------------------------
    # Validate conversation and document
    # ----------------------------------------

    async def _validate_conversation(
        self,
        conversation_id: UUID,
        user_id: UUID,
    ):

        conversation = (
            await self.conversation_repository.get_by_id(
                conversation_id=conversation_id,
                user_id=user_id,
            )
        )

        if not conversation:
            raise HTTPException(
                status_code=404,
                detail="Conversation not found",
            )

        document = (
            await self.document_repository.get_by_id(
                document_id=conversation.document_id,
                user_id=user_id,
            )
        )

        if not document:
            raise HTTPException(
                status_code=404,
                detail="Document not found",
            )

        if document.processing_status != "completed":
            raise HTTPException(
                status_code=409,
                detail="Document is not ready for chatting",
            )

        return conversation, document

    # ----------------------------------------
    # Save user message
    # ----------------------------------------

    async def _save_user_message(
        self,
        conversation,
        query: str,
    ) -> MessageResponse:

        try:

            message = await self.message_repository.create(
                conversation_id=conversation.id,
                role="user",
                content=query,
                sources=[],
                status="completed",
            )

            conversation.updated_at = datetime.now(
                timezone.utc
            )

            response = MessageResponse.model_validate(
                message
            )

            await self.db.commit()

            return response

        except Exception:

            await self.db.rollback()
            raise

    # ----------------------------------------
    # Save assistant message
    # ----------------------------------------

    async def _save_assistant_message(
        self,
        *,
        conversation_id: UUID,
        user_id: UUID,
        content: str,
        sources: list,
        status: str = "completed",
    ) -> MessageResponse:

        try:

            conversation = (
                await self.conversation_repository.get_by_id(
                    conversation_id=conversation_id,
                    user_id=user_id,
                )
            )

            if not conversation:
                raise HTTPException(
                    status_code=404,
                    detail="Conversation not found",
                )

            message = (
                await self.message_repository.create(
                    conversation_id=conversation_id,
                    role="assistant",
                    content=content,
                    sources=sources,
                    status=status,
                )
            )

            conversation.updated_at = datetime.now(
                timezone.utc
            )

            response = MessageResponse.model_validate(
                message
            )

            await self.db.commit()

            return response

        except Exception:

            await self.db.rollback()
            raise

    # ----------------------------------------
    # Prepare graph state
    # ----------------------------------------

    def _build_initial_state(
        self,
        *,
        query: str,
        document_id: UUID,
        user_id: UUID,
    ) -> dict:

        return {
            "query": query,
            "document_id": str(document_id),
            "user_id": str(user_id),
            "retrieved_docs": [],
            "answer": "",
            "sources": [],
            "error": None,
        }

    # ----------------------------------------
    # Build graph configuration
    # ----------------------------------------

    def _build_config(
        self,
        conversation_id: UUID,
    ) -> dict:

        return {
            "configurable": {
                "thread_id": get_conversation_thread_id(
                    conversation_id
                )
            }
        }

    # ----------------------------------------
    # Prepare request and persist question
    # ----------------------------------------

    async def _prepare_question(
        self,
        *,
        conversation_id: UUID,
        user_id: UUID,
        query: str,
    ):

        query = query.strip()

        if not query:
            raise HTTPException(
                status_code=400,
                detail="Question cannot be empty",
            )

        conversation, document = (
            await self._validate_conversation(
                conversation_id=conversation_id,
                user_id=user_id,
            )
        )

        # Capture before committing the transaction.
        document_id = document.id

        user_message = await self._save_user_message(
            conversation=conversation,
            query=query,
        )

        initial_state = self._build_initial_state(
            query=query,
            document_id=document_id,
            user_id=user_id,
        )

        config = self._build_config(
            conversation_id
        )

        return user_message, initial_state, config

    # ----------------------------------------
    # Validate final graph output
    # ----------------------------------------

    def _extract_answer(self, result: dict):

        if result.get("error"):
            raise RuntimeError(result["error"])

        answer = result.get("answer", "")
        sources = result.get("sources", [])

        if not isinstance(answer, str) or not answer.strip():
            raise RuntimeError("AI returned an empty answer")

        return answer, sources

    # ----------------------------------------
    # Persist generation failure
    # ----------------------------------------

    async def _record_failure(
        self,
        *,
        conversation_id: UUID,
        user_id: UUID,
        content: str = "Unable to generate an answer.",
    ):

        try:

            return await self._save_assistant_message(
                conversation_id=conversation_id,
                user_id=user_id,
                content=content,
                sources=[],
                status="failed",
            )

        except Exception:

            logger.exception(
                "Could not persist failed assistant message"
            )

            return None

    # ----------------------------------------
    # Non-streaming generation
    # ----------------------------------------

    async def ask_question(
        self,
        *,
        conversation_id: UUID,
        user_id: UUID,
        query: str,
    ) -> ChatResponse:

        user_message, initial_state, config = (
            await self._prepare_question(
                conversation_id=conversation_id,
                user_id=user_id,
                query=query,
            )
        )

        try:

            result = await self.agent.ask_question(
                initial_state,
                config=config,
            )

            answer, sources = self._extract_answer(
                result
            )

        except Exception as exc:

            logger.exception(
                "AI generation failed for conversation %s",
                conversation_id,
            )

            await self._record_failure(
                conversation_id=conversation_id,
                user_id=user_id,
            )

            raise HTTPException(
                status_code=502,
                detail="Unable to generate an AI response",
            ) from exc

        assistant_message = (
            await self._save_assistant_message(
                conversation_id=conversation_id,
                user_id=user_id,
                content=answer,
                sources=sources,
            )
        )

        return ChatResponse(
            user_message=user_message,
            assistant_message=assistant_message,
        )

    # ----------------------------------------
    # Prepare streaming response
    # ----------------------------------------

    async def stream_question(
        self,
        *,
        conversation_id: UUID,
        user_id: UUID,
        query: str,
    ) -> AsyncIterator[str]:

        user_message, initial_state, config = (
            await self._prepare_question(
                conversation_id=conversation_id,
                user_id=user_id,
                query=query,
            )
        )

        return self._generate_stream(
            conversation_id=conversation_id,
            user_id=user_id,
            user_message=user_message,
            initial_state=initial_state,
            config=config,
        )

    # ----------------------------------------
    # Actual SSE generator
    # ----------------------------------------

    async def _generate_stream(
        self,
        *,
        conversation_id: UUID,
        user_id: UUID,
        user_message: MessageResponse,
        initial_state: dict,
        config: dict,
    ) -> AsyncIterator[str]:

        final_state = {}
        streamed_parts: list[str] = []
        assistant_saved = False

        try:

            # Notify frontend that question is persisted.
            yield encode_sse({
                "type": "user_message",
                "message": user_message.model_dump(
                    mode="json"
                ),
            })

            async for mode, payload in (
                self.agent.stream_question(
                    initial_state,
                    config=config,
                )
            ):

                if mode == "messages":

                    chunk, metadata = payload

                    # Only stream tokens from the answer node.
                    if (
                        metadata.get("langgraph_node")
                        != "generate_answer"
                    ):
                        continue

                    # Prevent streaming completed AIMessage
                    # objects again.
                    if not isinstance(
                        chunk,
                        AIMessageChunk,
                    ):
                        continue

                    content = chunk.content

                    if isinstance(content, str) and content:

                        streamed_parts.append(content)

                        yield encode_sse({
                            "type": "token",
                            "content": content,
                        })

                elif mode == "values":

                    final_state = payload

            # Validate final answer and sources.
            answer, sources = self._extract_answer(
                final_state
            )

            # Handle answers generated without LLM streaming,
            # such as "No relevant information found".
            if not streamed_parts:

                yield encode_sse({
                    "type": "token",
                    "content": answer,
                })

            # Persist the canonical final graph answer.
            assistant_message = (
                await self._save_assistant_message(
                    conversation_id=conversation_id,
                    user_id=user_id,
                    content=answer,
                    sources=sources,
                )
            )

            assistant_saved = True

            # Send done only after successful commit.
            yield encode_sse({
                "type": "done",
                "message": assistant_message.model_dump(
                    mode="json"
                ),
            })

        except asyncio.CancelledError:

            logger.info(
                "Stream cancelled for conversation %s",
                conversation_id,
            )

            # Cancellation may occur when the browser closes
            # or the user presses Stop.
            # Rollback any unfinished transaction.
            await self.db.rollback()

            raise

        except Exception:

            logger.exception(
                "Streaming failed for conversation %s",
                conversation_id,
            )

            failed_message = None

            if not assistant_saved:

                failed_message = await self._record_failure(
                    conversation_id=conversation_id,
                    user_id=user_id,
                    content=(
                        "".join(streamed_parts)
                        or "Unable to generate an answer."
                    ),
                )

            yield encode_sse({
                "type": "error",
                "detail": "Unable to complete AI response",
                "message": (
                    failed_message.model_dump(mode="json")
                    if failed_message
                    else None
                ),
            })