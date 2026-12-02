import json
from types import SimpleNamespace
from unittest.mock import AsyncMock
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.api.v1.endpoints.chat import get_chat_service
from app.core.auth_security import create_refresh_token
from app.dependencies.auth import get_current_user
from app.main import app
from app.utils.sse import encode_sse


@pytest.fixture
def client():
    # Construct without entering the production database lifespan.
    client = TestClient(app)
    try:
        yield client
    finally:
        client.close()
        app.dependency_overrides.clear()


def test_health(client):
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "healthy"}


def test_documents_require_authentication(client):
    assert client.get("/api/v1/documents").status_code == 401


def test_refresh_cookie_is_rejected_as_an_access_token(client):
    token, _ = create_refresh_token(uuid4())
    client.cookies.set("access_token", token)
    response = client.get("/api/v1/documents")
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid access token"


def test_chat_route_streams_events_and_passes_request_context(client):
    user_id = uuid4()
    conversation_id = uuid4()
    event = {"type": "token", "content": "Page 1"}

    async def stream():
        yield encode_sse(event)

    service = SimpleNamespace(stream_question=AsyncMock(return_value=stream()))
    app.dependency_overrides[get_current_user] = lambda: SimpleNamespace(id=user_id)
    app.dependency_overrides[get_chat_service] = lambda: service

    response = client.post(
        f"/api/v1/conversations/{conversation_id}/messages/stream",
        json={"query": "  Summarize the PDF.  "},
    )

    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/event-stream")
    assert response.headers["x-accel-buffering"] == "no"
    assert response.text.endswith("\n\n")
    assert json.loads(response.text.removeprefix("data: ")) == event
    service.stream_question.assert_awaited_once_with(
        conversation_id=conversation_id,
        user_id=user_id,
        query="Summarize the PDF.",
    )
