from uuid import UUID
from datetime import datetime, timezone

from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.conversation import Conversation
from app.db.models.chat_message import ChatMessage

from app.repositories.document_repository import (
    DocumentRepository,
)

from app.repositories.conversation_repository import (
    ConversationRepository,
)

from app.repositories.message_repository import (
    MessageRepository,
)


class ConversationService:

    def __init__(self, db: AsyncSession):

        self.db = db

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
    # Create a new conversation
    # ----------------------------------------

    async def create_conversation(
        self,
        *,
        user_id: UUID,
        document_id: UUID,
        title: str = "New conversation",
    ) -> Conversation:

        document = await self.document_repository.get_by_id(
            document_id=document_id,
            user_id=user_id,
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

        try:
            conversation = (
                await self.conversation_repository.create(
                    user_id=user_id,
                    document_id=document_id,
                    title=title.strip() or "New conversation",
                )
            )

            conversation_id = conversation.id

            await self.db.commit()

        except Exception:
            await self.db.rollback()
            raise

        return await self.get_conversation(
            conversation_id=conversation_id,
            user_id=user_id,
        )

    # ----------------------------------------
    # Get conversation by ID
    # ----------------------------------------

    async def get_conversation(
        self,
        *,
        conversation_id: UUID,
        user_id: UUID,
    ) -> Conversation:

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

        return conversation

    # ----------------------------------------
    # Get all user conversations
    # ----------------------------------------

    async def get_user_conversations(
        self,
        *,
        user_id: UUID,
    ) -> list[Conversation]:

        return (
            await self.conversation_repository
            .get_user_conversations(user_id=user_id)
        )

    # ----------------------------------------
    # Get conversations for a document
    # ----------------------------------------

    async def get_document_conversations(
        self,
        *,
        document_id: UUID,
        user_id: UUID,
    ) -> list[Conversation]:

        document = await self.document_repository.get_by_id(
            document_id=document_id,
            user_id=user_id,
        )

        if not document:
            raise HTTPException(
                status_code=404,
                detail="Document not found",
            )

        return await self.conversation_repository.get_by_document(
            document_id=document_id,
            user_id=user_id,
        )

    # ----------------------------------------
    # Get conversation messages
    # ----------------------------------------

    async def get_messages(
        self,
        *,
        conversation_id: UUID,
        user_id: UUID,
        limit: int = 50,
        offset: int = 0,
    ) -> list[ChatMessage]:

        await self.get_conversation(
            conversation_id=conversation_id,
            user_id=user_id,
        )

        return await self.message_repository.get_messages(
            conversation_id=conversation_id,
            user_id=user_id,
            limit=limit,
            offset=offset,
        )

    # ----------------------------------------
    # Update conversation title
    # ----------------------------------------

    async def update_title(
        self,
        *,
        conversation_id: UUID,
        user_id: UUID,
        title: str,
    ) -> Conversation:

        conversation = await self.get_conversation(
            conversation_id=conversation_id,
            user_id=user_id,
        )

        title = title.strip()

        if not title:
            raise HTTPException(
                status_code=400,
                detail="Conversation title cannot be empty",
            )

        try:
            await self.conversation_repository.update_title(
                conversation=conversation,
                title=title,
            )

            conversation.updated_at = datetime.now(
                timezone.utc
            )

            await self.db.commit()

        except Exception:
            await self.db.rollback()
            raise

        return await self.get_conversation(
            conversation_id=conversation_id,
            user_id=user_id,
        )