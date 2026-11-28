from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.conversation import Conversation
from app.db.models.chat_message import ChatMessage


class MessageRepository:

    def __init__(self, db: AsyncSession):
        self.db = db

    async def get_messages(
        self,
        *,
        conversation_id: UUID,
        user_id: UUID,
        limit: int = 50,
        offset: int = 0,
    ) -> list[ChatMessage]:

        statement = (
            select(ChatMessage)
            .join(
                Conversation,
                ChatMessage.conversation_id == Conversation.id,
            )
            .where(
                Conversation.id == conversation_id,
                Conversation.user_id == user_id,
            )
            .order_by(
                ChatMessage.created_at.desc(),
                ChatMessage.id.desc(),
            )
            .limit(limit)
            .offset(offset)
        )

        result = await self.db.scalars(statement)

        return list(result.all())

    async def create(
        self,
        *,
        conversation_id: UUID,
        role: str,
        content: str,
        sources: list | None = None,
        status: str = "completed",
    ) -> ChatMessage:

        message = ChatMessage(
            conversation_id=conversation_id,
            role=role,
            content=content,
            sources=sources or [],
            status=status,
        )

        self.db.add(message)

        await self.db.flush()

        return message