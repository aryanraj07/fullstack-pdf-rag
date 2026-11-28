
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from langgraph.checkpoint.postgres.aio import AsyncPostgresSaver
from app.api.v1.router import api_router
from app.db.database import close_database
from dotenv import load_dotenv
import os
from app.agents.production_agent import ProductionAgent
load_dotenv()

LANGGRAPH_DATABASE_URL = os.getenv("LANGGRAPH_DATABASE_URL")
FRONTEND_URL = os.getenv(
    "FRONTEND_URL",
    "http://localhost:3000"
).strip().rstrip("/")

ALLOWED_ORIGINS = list({
    "http://localhost:3000",
    FRONTEND_URL
})
@asynccontextmanager
async def lifespan(app: FastAPI):

    print("Starting application...")

    async with AsyncPostgresSaver.from_conn_string(
        LANGGRAPH_DATABASE_URL
    ) as checkpointer:

        await checkpointer.setup()

        # Create the production agent with an active checkpointer.
        app.state.production_agent = ProductionAgent(
            checkpointer=checkpointer
        )

        print("LangGraph QA agent initialized.")

        yield
        await close_database()
    print("Application shutting down.")


app = FastAPI(
    title="PDF RAG API",
    description="PDF ingestion and conversational RAG application",
    version="1.0.0",
    lifespan=lifespan
)



# Allow your Next.js development server
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"]
)

app.include_router(
    api_router,
    prefix="/api/v1"
)


@app.get("/")
def root():

    return {
        "message": "PDF RAG API is running"
    }


@app.get("/health")
def health():

    return {
        "status": "healthy"
    }
