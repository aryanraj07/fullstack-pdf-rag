
from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict


class DocumentResponse(BaseModel):

    id: UUID
    original_file_name: str
    file_size: int
    processing_status: str

    total_pages: int | None = None
    total_chunks: int | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DocumentUploadResponse(BaseModel):

    document_id: UUID
    filename: str
    status: str
    is_duplicate: bool
    message: str
