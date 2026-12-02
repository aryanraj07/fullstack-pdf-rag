import os


# Settings are constructed during import. Keep pytest independent of local
# .env files, inherited credentials, and real service addresses.
os.environ.update(
    APP_ENV="development",
    DEBUG="false",
    OPENAI_API_KEY="unused-test-key",
    DATABASE_URL="postgresql+asyncpg://test:test@127.0.0.1:1/test",
    PGVECTOR_DATABASE_URL="postgresql+psycopg://test:test@127.0.0.1:1/test",
    LANGGRAPH_DATABASE_URL="postgresql://test:test@127.0.0.1:1/test",
    JWT_SECRET_KEY="offline-test-signing-key-at-least-32-characters",
    LANGCHAIN_TRACING_V2="false",
    LANGSMITH_TRACING="false",
    FRONTEND_URL="http://localhost:3000",
)
