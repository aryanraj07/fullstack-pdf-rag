from uuid import UUID
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from app.db.models.document import Document
class DocumentRepository:
    def __init__(self,db:AsyncSession):
        self.db=db
    async def get_by_hash(self,user_id:UUID,file_hash:str,)->Document |None:
        statement=select(Document).where(Document.user_id==user_id,Document.file_hash==file_hash)
        return  await self.db.scalar(statement)
    async def get_by_id(self,document_id:UUID,user_id:UUID)->Document | None:
        statement=select(Document).where(Document.id==document_id,Document.user_id==user_id)
        return await self.db.scalar(statement)
    async def get_user_documents(self,user_id:UUID)->list[Document]:
        statement = (
            select(Document)
            .where(Document.user_id == user_id)
            .order_by(Document.created_at.desc())
        )
        result=await self.db.scalars(statement)
        return list(result.all())
    async def create(self,*,document_id:UUID,user_id:UUID,file_hash:str,filename:str,file_size:int,storage_key:str,storage_provider:str="cloudflare_r2")->Document:
        document=Document(
            id=document_id,
            user_id=user_id,
            file_hash=file_hash,
            original_file_name=filename,
            file_size=file_size,
            storage_key=storage_key,
            storage_provider=storage_provider,
            processing_status="processing",
            embedding_model="text-embedding-3-small",
        )
        self.db.add(document)
        await self.db.flush()
        return document
    async def update_processing_status(self,document:Document,status:str,*,total_pages:int|None=None,total_chunks:int | None=None)->Document:
        document.processing_status=status
        if total_pages is not None:
            document.total_pages=total_pages
        if total_chunks is not None:
            document.total_chunks=total_chunks
        await self.db.flush()                        
        return document












