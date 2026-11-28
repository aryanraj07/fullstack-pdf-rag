from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload
from sqlalchemy import select
from app.db.models.conversation import Conversation
class ConversationRepository:
    def __init__(self,db:AsyncSession):
        self.db=db
    async def get_by_id(self,conversation_id:UUID,user_id:UUID)->Conversation|None:
        statement=select(Conversation).where(Conversation.id==conversation_id,
                                                 Conversation.user_id==user_id).options(selectinload(Conversation.document))
        return await self.db.scalar(statement)
    async def get_user_conversations(self,user_id:UUID)->list[Conversation]:
        statement=select(Conversation).where(Conversation.user_id==user_id).options(selectinload(Conversation.document)).order_by(Conversation.updated_at.desc(),Conversation.id.desc())
        result=await self.db.scalars(statement)
        return list(result.all())
    async def get_by_document(self,document_id:UUID,user_id:UUID)->list[Conversation]:
        statement=select(Conversation).where(Conversation.user_id==user_id,Conversation.document_id==document_id).options(selectinload(Conversation.document)).order_by(Conversation.updated_at.desc(),Conversation.id.desc())
        result=await self.db.scalars(statement)
        return list(result.all())
    
    async def create(self,*,user_id:UUID,document_id:UUID,title:str)->Conversation:
        conversation = Conversation(
            user_id=user_id,
            document_id=document_id,
            title=title,
        )
        self.db.add(conversation)
        await self.db.flush()
        return conversation
    async def update_title(
        self,
        conversation: Conversation,
        title: str,
    ) -> Conversation:

        conversation.title = title

        await self.db.flush()

        return conversation
    async def delete(
        self,
        conversation: Conversation,
    ) -> None:

        await self.db.delete(conversation)

        await self.db.flush()
    


        
            

