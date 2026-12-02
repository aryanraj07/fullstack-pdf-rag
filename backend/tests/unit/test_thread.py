from uuid import uuid4

from app.utils.thread import get_conversation_thread_id


def test_conversation_thread_id():
    conversation_id = str(uuid4())

    result = get_conversation_thread_id(conversation_id)

    assert result == f"conversation:{conversation_id}"


def test_same_conversation_has_same_thread():
    conversation_id = str(uuid4())

    first = get_conversation_thread_id(conversation_id)
    second = get_conversation_thread_id(conversation_id)

    assert first == second


def test_different_conversations_have_different_threads():
    first = get_conversation_thread_id(str(uuid4()))
    second = get_conversation_thread_id(str(uuid4()))

    assert first != second