
from app.graphs.ingestion.graph import build_ingestion_graph
from app.graphs.qa.graph import build_qa_graph
from typing import Any
from rich import print

class ProductionAgent:

    def __init__(self,checkpointer):

        self.ingestion_graph = build_ingestion_graph()
        self.qa_graph = build_qa_graph(
            checkpointer=checkpointer
        )

    async def ask_question(self,     state: dict[str, Any],
        config: dict[str, Any],)->dict[str,Any]:
        return await self.qa_graph.ainvoke(
            state,
            config=config
        )
    async def stream_question(
    self,
    initial_state,
    config,
    ):
        async for mode, payload in self.qa_graph.astream(
        initial_state,
        config=config,
        stream_mode=["messages", "values"],
        ):
            yield mode, payload
    async def ingest_pdf(self, state: dict[str,Any])->dict[str,Any]:
        return await self.ingestion_graph.ainvoke(state)



# One shared instance for the application

