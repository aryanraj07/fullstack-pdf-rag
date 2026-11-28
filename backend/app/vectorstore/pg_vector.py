import os
from dotenv import load_dotenv
from langchain_postgres import PGVector
from langchain_openai import OpenAIEmbeddings

load_dotenv()

DATABASE_URL = os.getenv("PGVECTOR_DATABASE_URL")

embeddings = OpenAIEmbeddings(
    model="text-embedding-3-small"
)
def connect_to_pgvector():

    if not DATABASE_URL:
        raise ValueError("DATABASE_URL is missing")

    return PGVector(
        embeddings=embeddings,
        collection_name="production_docs",
        connection=DATABASE_URL,
        use_jsonb=True,
        async_mode=True,
    )