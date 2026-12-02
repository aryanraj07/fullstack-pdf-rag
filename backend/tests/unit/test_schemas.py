import pytest
from pydantic import ValidationError

from app.schemas.chat import ChatRequest


def test_chat_request_trims_question():
    assert ChatRequest(query="  Summarize the PDF.  ").query == "Summarize the PDF."


@pytest.mark.parametrize("query", ["", "   ", "a" * 5001])
def test_chat_request_rejects_invalid_question(query):
    with pytest.raises(ValidationError):
        ChatRequest(query=query)
