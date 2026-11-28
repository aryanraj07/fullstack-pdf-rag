
from typing import TypedDict, Optional, List
from langchain_core.documents import Document


class IngestionState(TypedDict):
    # Input supplied by DocumentService
    pdf_path: str
    filename: str
    user_id: str
    document_id: str
    file_hash: str

    # Extraction
    extracted_documents: List[Document]
    total_pages: int

    # Chunking
    chunks: List[Document]
    total_chunks: int

    # Output
    status: str
    error: Optional[str]
