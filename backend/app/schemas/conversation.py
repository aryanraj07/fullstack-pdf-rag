from datetime import datetime
from uuid import UUID
from typing import Literal

from pydantic import BaseModel, Field,ConfigDict
# conversation

class ConversationCreate(BaseModel):
    document_id: UUID
    title: str = Field(
        default="New conversation",
        min_length=1,
        max_length=255,
    )

class ConversationUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=255)
class ConversationResponse(BaseModel):
    model_config=ConfigDict(from_attributes=True)
    id: UUID
    document_id: UUID
    title: str
    created_at: datetime
    updated_at: datetime
class MessageCreate(BaseModel):
   query: str = Field(
        min_length=1,
        max_length=10000,
    )


class MessageResponse(BaseModel):
    model_config=ConfigDict(from_attributes=True)
    id: UUID
    conversation_id: UUID
    role: Literal["user","assistant"]
    content: str
    sources: list[dict] = Field(default_factory=list)
    status: Literal["streaming","completed","failed"]
    created_at: datetime



class SendMessageResponse(BaseModel):
    user_message: MessageResponse

    assistant_message: MessageResponse