from app.graphs.ingestion.graph import build_ingestion_graph


graph = build_ingestion_graph()

result = graph.invoke({

    "pdf_path": "storage/uploads/6838712903.pdf",

    "filename": "6838712903.pdf",

    "is_valid": False,

    "file_hash": "",

    "document_id": None,

    "is_duplicate": False,

    "extracted_documents": [],

    "chunks": [],

    "total_pages": 0,

    "total_chunks": 0,

    "status": "pending",

    "error": None
})

print("\nINGESTION RESULT")

print("Status:", result["status"])
print("Document ID:", result["document_id"])
print("Hash:", result["file_hash"])
print("Pages:", result["total_pages"])
print("Chunks:", result["total_chunks"])
print("Duplicate:", result["is_duplicate"])
