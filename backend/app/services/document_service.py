
from pathlib import Path
from uuid import UUID, uuid4
import logging
import tempfile
import hashlib
import pymupdf
from fastapi import UploadFile, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.exc import IntegrityError
from app.services.storage.cloudflare_r2 import CloudflareR2Storage
from app.repositories.document_repository import DocumentRepository
from functools import lru_cache
logger = logging.getLogger(__name__)
BASE_DIR = Path(__file__).resolve().parents[2]
UPLOAD_DIR = BASE_DIR / "storage" / "uploads"

MAX_FILE_SIZE = 20 * 1024 * 1024  # 20 MB
CHUNK_SIZE = 1024 * 1024

@lru_cache
def get_storage()->CloudflareR2Storage:
    return CloudflareR2Storage()
def validate_pdf_file(pdf_path:Path)->None:
    if not pdf_path.exists() or pdf_path.stat().st_size==0:
        raise HTTPException(
            status_code=400,
            detail="Upload Pdf is empty"
        )
    with pdf_path.open('rb')as file:
        header=file.read(5)
    if header != b"%PDF-":
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file",
        )
    try:
        with pymupdf.open(str(pdf_path))as pdf:
            if len(pdf) ==0:
                raise HTTPException(
                    status_code="400",
                    detail="Pdf contains no pages"
                )

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(
            status_code=400,
            detail="Unable to read the uploaded pdf"
        )from exc
async def save_temp_file(
        file:UploadFile,
)->tuple[Path,int,str]:
    total_size=0
    sha256=hashlib.sha256()
    temp=tempfile.NamedTemporaryFile(
        mode='wb',
        suffix=".pdf",
        delete=False
    )
    temp_path=Path(temp.name)
    try:
        with temp:
            while True:
                chunk=await file.read(CHUNK_SIZE)
                if not chunk:
                    break
                total_size+=len(chunk)
                if total_size >  MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=413,
                        detail="PDF exceeds the 20 MB limit"
                    )
                sha256.update(chunk)
                temp.write(chunk)
        if total_size ==0:
            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty"
            )   
        return temp_path,total_size,sha256.hexdigest()     
    except Exception:
        temp_path.unlink(missing_ok=True)
        raise
def upload_response(
        document_id:UUID,
        filename:str,
        status:str,
        is_duplicate:bool=False

)->dict:
    return {
        "document_id": str(document_id),
        "filename": filename,
        "status": status,
        "is_duplicate": is_duplicate,
        "message": (
            "Document already processed"
            if is_duplicate
            else (
                "Document is being processed"
                if status == "processing"
                else "Document ingested successfully"
            )
        ),
    }
    


async def ingest_document(
    file: UploadFile,
    production_agent,
    user_id: UUID,
    db: AsyncSession,
):

    if not file.filename:
        raise HTTPException(
            status_code=400,
            detail="Filename is required",
        )

    if Path(file.filename).suffix.lower() != ".pdf":
        raise HTTPException(
            status_code=400,
            detail="Only PDF files are supported",
        )

    filename = Path(file.filename).name

    if len(filename) > 255:
        raise HTTPException(
            status_code=400,
            detail="Filename is too long",
        )

    repository = DocumentRepository(db)
    storage = get_storage()

    pdf_path: Path | None = None
    storage_key: str | None = None
    document = None
    uploaded_to_r2 = False

    try:
        # 1. Save the uploaded file temporarily on FastAPI.
        pdf_path, file_size, file_hash = await save_temp_file(file)

        # 2. Validate the PDF.
        validate_pdf_file(pdf_path)

        # 3. Check for an existing document belonging to this user.
        existing = await repository.get_by_hash(
            user_id=user_id,
            file_hash=file_hash,
        )

        if existing:
            if existing.processing_status == "completed":
                return upload_response(
                    existing.id,
                    filename,
                    "completed",
                    is_duplicate=True,
                )

            if existing.processing_status == "processing":
                return upload_response(
                    existing.id,
                    filename,
                    "processing",
                )

            if existing.processing_status != "failed":
                raise HTTPException(
                    status_code=409,
                    detail="Document cannot currently be processed",
                )

            # Retry a failed document with the same document ID.
            document = existing
            storage_key = document.storage_key

        else:
            # 4. Generate a document ID and R2 object key.
            document_id = uuid4()

            storage_key = (
                f"users/{user_id}/documents/"
                f"{document_id}/original.pdf"
            )

        # 5. Upload the original PDF to Cloudflare R2.
        await storage.upload_file(
            source_path=pdf_path,
            storage_key=storage_key,
        )

        uploaded_to_r2 = True

        # Optional verification during initial integration/testing.
        if not await storage.file_exists(storage_key):
            raise RuntimeError("PDF upload to R2 could not be verified")

        # 6. Create the PostgreSQL document record.
        if document is None:
            try:
                document = await repository.create(
                    document_id=document_id,
                    user_id=user_id,
                    file_hash=file_hash,
                    filename=filename,
                    file_size=file_size,
                    storage_key=storage_key,
                    storage_provider="cloudflare_r2",
                )

                await db.commit()

            except IntegrityError:
                await db.rollback()

                # Another request may have registered the same PDF.
                await storage.delete_file(storage_key)
                uploaded_to_r2 = False

                existing = await repository.get_by_hash(
                    user_id=user_id,
                    file_hash=file_hash,
                )

                if existing:
                    if existing.processing_status == "completed":
                        return upload_response(
                            existing.id,
                            filename,
                            "completed",
                            is_duplicate=True,
                        )

                    if existing.processing_status == "processing":
                        return upload_response(
                            existing.id,
                            filename,
                            "processing",
                        )

                raise HTTPException(
                    status_code=409,
                    detail="Document registration conflict. Please retry.",
                )

        else:
            # Retry an existing failed document.
            document.original_file_name = filename
            document.file_size = file_size

            await repository.update_processing_status(
                document,
                "processing",
            )

            await db.commit()

        # 7. Pass the SAME temporary PDF to the AI workflow.
        initial_state = {
            "pdf_path": str(pdf_path.resolve()),
            "filename": filename,
            "document_id": str(document.id),
            "user_id": str(user_id),
            "file_hash": file_hash,
            "extracted_documents": [],
            "total_pages": 0,
            "chunks": [],
            "total_chunks": 0,
            "status": "processing",
            "error": None,
        }

        result = await production_agent.ingest_pdf(initial_state)

        # 8. Update the document after successful ingestion.
        if result.get("error"):
            raise RuntimeError(result["error"])

        if result.get("status") != "vectors_stored":
            raise RuntimeError(
        "Document ingestion did not complete successfully"
    )
        await repository.update_processing_status(
            document,
            "completed",
            total_pages=result["total_pages"],
            total_chunks=result["total_chunks"],
        )

        await db.commit()

        return upload_response(
            document.id,
            filename,
            "completed",
        )

    except HTTPException:
        await db.rollback()

        # If the document was already registered, retain R2
        # and mark it failed when processing has not completed.
        if document is not None:
            try:
                current = await repository.get_by_id(
                    document.id,
                    user_id,
                )

                if current:
                    await repository.update_processing_status(
                        current,
                        "failed",
                    )
                    await db.commit()

            except Exception:
                await db.rollback()
                logger.exception("Could not mark document as failed")

        elif uploaded_to_r2 and storage_key:
            try:
                await storage.delete_file(storage_key)
            except Exception:
                logger.exception("Could not clean up R2 object")

        raise

    except Exception as exc:
        await db.rollback()

        logger.exception("Document ingestion failed")

        if document is not None:
            try:
                current = await repository.get_by_id(
                    document.id,
                    user_id,
                )

                if current:
                    await repository.update_processing_status(
                        current,
                        "failed",
                    )
                    await db.commit()

            except Exception:
                await db.rollback()
                logger.exception("Could not mark document as failed")

        elif uploaded_to_r2 and storage_key:
            try:
                await storage.delete_file(storage_key)
            except Exception:
                logger.exception("Could not clean up R2 object")

        raise HTTPException(
            status_code=500,
            detail="Document ingestion failed",
        ) from exc

    finally:
        if pdf_path:
            pdf_path.unlink(missing_ok=True)
