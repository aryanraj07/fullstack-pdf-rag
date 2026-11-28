import uuid
import hashlib
from pathlib import Path
BASE_DIR = Path(__file__).resolve().parents[3]
from app.graphs.ingestion.state import IngestionState
from langchain_community.document_loaders import PyMuPDFLoader
import pytesseract
from typing import List
from io import BytesIO
import pymupdf
from dotenv import load_dotenv
from app.db.database import AsyncSessionLocal
from app.db.models.document import Document as DocumentModel
from sqlalchemy import select
from PIL import Image
from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter
from app.vectorstore.pg_vector import connect_to_pgvector


def extract_content(state:IngestionState)->dict:
     
    """
    Extract text from each PDF page.
    Use OCR when native text extraction is insufficient.
    """
    extracted_documents = []
    pdf_path=state["pdf_path"]
    with pymupdf.open(pdf_path) as pdf:
        total_pages = len(pdf)
        for page_index, page in enumerate(pdf):
            page_number = page_index + 1
            text = page.get_text("text").strip()
            method = "native"
            # OCR fallback
            if len(text) < 50:

                print(
                    f"Page {page_number}: running OCR..."
                )

                pix = page.get_pixmap(
                    matrix=pymupdf.Matrix(2, 2),
                    alpha=False
                )

                image_bytes = pix.tobytes("png")

                with Image.open(
                    BytesIO(image_bytes)
                ) as image:

                    ocr_text = pytesseract.image_to_string(
                        image,
                        lang="eng"
                    ).strip()

                if len(ocr_text) > len(text):
                    text = ocr_text
                    method = "ocr"

            if not text:
                print(
                    f"Page {page_number}: no text extracted"
                )
                continue

            extracted_documents.append(
                Document(
                    page_content=text,
                    metadata={
                        "document_id": state["document_id"],
                        "user_id":state["user_id"],
                        "file_hash": state["file_hash"],
                        "source": state["filename"],
                        "page_number": page_number,
                        "extraction_method": method
                    }
                )
            )
            
        if not extracted_documents:
            raise ValueError(
                    "No extractable text found in PDF"
            )

        return {
            "extracted_documents": extracted_documents,
            "total_pages": total_pages
        }
def chunk_documents(state:IngestionState):
    print("Entered inside the chunk document node")
    documents=state["extracted_documents"]
    splitter=RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=150,
        add_start_index=True
    )
    chunks=splitter.split_documents(documents)
    if not chunks:
        raise ValueError("No chunks generated")
    for index,chunk in enumerate(chunks):
        chunk.metadata["chunk_index"]=index
        # ownership
        chunk.metadata['document_id']=state["document_id"]
        chunk.metadata['user_id']=state["user_id"]
        chunk.metadata['file_hash']=state["file_hash"]

    return {
        "chunks":chunks,
        "total_chunks":len(chunks)
    }        
async def store_embeddings(state: IngestionState) -> dict:

    vectorstore = connect_to_pgvector()

    document_id = state["document_id"]
    
    chunks = state["chunks"]

    ids = [
        f"{document_id}_{index}"
        for index in range(len(chunks))
    ]
    await vectorstore.aadd_documents(
        documents=chunks,
        ids=ids,
    )
    return {
        "status": "vectors_stored",
    }
async def update_document_status(state:IngestionState):
    print("Inside the update document status ")
    async with AsyncSessionLocal()as db:
        document=await db.get(DocumentModel,uuid.UUID(state["document_id"]))
        if not document:
            raise ValueError("Document registry not found")
        document.total_pages=state["total_pages"]
        document.total_chunks=state["total_chunks"]
        document.processing_status="completed"
        await db.commit()
        return {
            "status":"completed"
        }
async def handle_failure(state: IngestionState):

    print("Handling ingestion failure...")

    document_id = state.get("document_id")

    if document_id:

        async with AsyncSessionLocal() as db:

            document = await db.get(
                DocumentModel,
                uuid.UUID(str(document_id))
            )

            if document:
                document.processing_status = "failed"
                await db.commit()

    return {
        "status": "failed"
    }






    # print(len(documents))
    # print(type(documents))

#  load the pdf docuemnts


# data=process_pdf()
# print(data)


   
           
           
# chunk them dciding normal or ocr chunking 
# store the chunks in pgvector
# if __name__ == "__main__":
#     # load_document("6838712903.pdf")
#     # process_pdf()

