from uuid import UUID
def get_conversation_thread_id(conversation_id: str) -> str:
    return f"conversation:{conversation_id}"