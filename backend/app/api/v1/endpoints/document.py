
from uuid import UUID
from app.db.models.user import User
from fastapi import APIRouter,Depends, UploadFile, File, HTTPException,Request
from app.dependencies.auth import get_current_user
from sqlalchemy import select

from app.schemas.document import (
    DocumentResponse,
    DocumentUploadResponse
)

from app.services.document_service import ingest_document

from app.db.database import AsyncSession,get_db
from app.db.models.document import Document as DocumentModel
from app.repositories.document_repository import DocumentRepository

router = APIRouter(
    prefix="/documents",
    tags=["Documents"]
)


@router.post(
    "/upload",
    response_model=DocumentUploadResponse
)
async def upload_document(
    request:Request,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db:AsyncSession=Depends(get_db)
):

    try:
        production_agent=request.app.state.production_agent
        result =await ingest_document(file,production_agent,user_id=current_user.id,db=db)
        
        return result

    finally:
        await file.close()


@router.get(
    "",
    response_model=list[DocumentResponse],

)
async def get_documents( current_user: User = Depends(get_current_user),db:AsyncSession=Depends(get_db)):
    repository=DocumentRepository(db)
    return await repository.get_user_documents(current_user.id)
   
    
@router.get(
    "/{document_id}",
    response_model=DocumentResponse
)
async def get_document(document_id: UUID, current_user: User = Depends(get_current_user),db:AsyncSession=Depends(get_db)):
    repository = DocumentRepository(db)
    document=await repository.get_by_id(
        document_id=document_id,
        user_id=current_user.id
    )


    if not document:
        raise HTTPException(
                status_code=404,
                detail="Document not found"
        )

    return document
