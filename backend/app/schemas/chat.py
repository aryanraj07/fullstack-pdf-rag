
# from typing import Literal
# from uuid import UUID
# from app.schemas.conversation import MessageResponse
# from pydantic import BaseModel, Field
# class ChatMessage(BaseModel):
#     role: Literal["user", "assistant"]
#     content: str
# class ChatRequest(BaseModel):
#     # thread_id: UUID
#     query: str = Field(
#         min_length=1,
#         max_length=5000
#     )

#     # messages: list[ChatMessage] = Field(
#     #     default_factory=list
#     # )


# class SourceResponse(BaseModel):
#     source: str
#     page_number: int | str

# class ChatResponse(BaseModel):
#   user_message:MessageResponse
#   assistant_message:MessageResponse


from pydantic import BaseModel, Field, field_validator

from app.schemas.conversation import MessageResponse


class ChatRequest(BaseModel):

    query: str = Field(
        min_length=1,
        max_length=5000,
    )

    @field_validator("query")
    @classmethod
    def validate_query(cls, value: str) -> str:

        value = value.strip()

        if not value:
            raise ValueError("Question cannot be empty")

        return value


class ChatResponse(BaseModel):

    user_message: MessageResponse

    assistant_message: MessageResponse