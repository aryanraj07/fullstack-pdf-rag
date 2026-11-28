
from langgraph.graph import StateGraph, START, END

from app.graphs.ingestion.state import IngestionState

from app.graphs.ingestion.nodes import (
    extract_content,
    chunk_documents,
    store_embeddings,
)


def build_ingestion_graph():

    workflow = StateGraph(IngestionState)

    workflow.add_node("extract_content", extract_content)
    workflow.add_node("chunk_documents", chunk_documents)
    workflow.add_node("store_embeddings", store_embeddings)

    workflow.add_edge(START, "extract_content")
    workflow.add_edge("extract_content", "chunk_documents")
    workflow.add_edge("chunk_documents", "store_embeddings")
    workflow.add_edge("store_embeddings", END)

    return workflow.compile()
