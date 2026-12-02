from unittest.mock import AsyncMock
from uuid import uuid4

import pymupdf
import pytest
from fastapi import HTTPException

from app.graphs.ingestion import nodes
from app.graphs.ingestion.graph import build_ingestion_graph
from app.services.document_service import validate_pdf_file


def test_invalid_pdf_contents_are_rejected(tmp_path):
    path = tmp_path / "invalid.pdf"
    path.write_text("Plain text")

    with pytest.raises(HTTPException) as error:
        validate_pdf_file(path)

    assert error.value.status_code == 400


async def test_ingestion_graph_preserves_page_and_ownership_metadata(tmp_path, monkeypatch):
    path = tmp_path / "sample.pdf"
    with pymupdf.open() as pdf:
        page = pdf.new_page()
        page.insert_text(
            (72, 72),
            "Quarterly results include a summary of revenue and operating expenses.",
        )
        pdf.new_page()
        pdf.save(path)

    validate_pdf_file(path)
    monkeypatch.setattr(nodes.pytesseract, "image_to_string", lambda *args, **kwargs: "Scanned table")
    vectorstore = AsyncMock()
    monkeypatch.setattr(nodes, "connect_to_pgvector", lambda: vectorstore)
    document_id = str(uuid4())
    user_id = str(uuid4())

    result = await build_ingestion_graph().ainvoke({
        "pdf_path": str(path),
        "filename": path.name,
        "document_id": document_id,
        "user_id": user_id,
        "file_hash": "test-digest",
    })

    assert result["status"] == "vectors_stored"
    assert result["total_pages"] == result["total_chunks"] == 2
    vectorstore.aadd_documents.assert_awaited_once()
    call = vectorstore.aadd_documents.await_args.kwargs
    assert call["ids"] == [f"{document_id}_0", f"{document_id}_1"]
    native, scanned = call["documents"]
    assert native.metadata["extraction_method"] == "native"
    assert native.metadata["page_number"] == 1
    assert scanned.metadata["extraction_method"] == "ocr"
    assert scanned.metadata["page_number"] == 2
    assert scanned.page_content == "Scanned table"
    for chunk in call["documents"]:
        assert chunk.metadata["user_id"] == user_id
        assert chunk.metadata["document_id"] == document_id
        assert chunk.metadata["source"] == path.name
