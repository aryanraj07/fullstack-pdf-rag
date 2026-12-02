# PDF RAG backend

FastAPI exposes authentication, PDF ingestion, conversations, and document-scoped chat. Start commands from the `backend` directory so the app and Alembic find `.env`.

## Local setup

1. Install uv, Python 3.14 (`uv python install 3.14`), and Tesseract with English language data. Ensure `tesseract --version` works from your terminal.
2. Create a local PostgreSQL database such as `pdf_rag`. Install pgvector for your PostgreSQL server version and run `CREATE EXTENSION IF NOT EXISTS vector;` in the database used for embeddings. Give the local app user permission to create tables in its schema for Alembic, LangChain, and LangGraph.
3. Create `backend/.env` or update your existing file. Use your own OpenAI API key and Cloudflare R2 bucket credentials for the live app. Generate a JWT signing key with `uv run python -c "import secrets; print(secrets.token_urlsafe(48))"` after installing dependencies.

```dotenv
APP_ENV=development
DEBUG=false
FRONTEND_URL=http://localhost:3000
LANGCHAIN_TRACING_V2=false

DATABASE_URL=postgresql+asyncpg://pdf_user:local_password@localhost:5432/pdf_rag
PGVECTOR_DATABASE_URL=postgresql+psycopg://pdf_user:local_password@localhost:5432/pdf_rag
LANGGRAPH_DATABASE_URL=postgresql://pdf_user:local_password@localhost:5432/pdf_rag

OPENAI_API_KEY=
JWT_SECRET_KEY=
CLOUDFLARE_R2_ACCOUNT_ID=
CLOUDFLARE_R2_ACCESS_KEY_ID=
CLOUDFLARE_R2_SECRET_ACCESS_KEY=
CLOUDFLARE_R2_BUCKET_NAME=
```

The three database URLs may use the same database. SQLAlchemy uses asyncpg for application records, LangChain uses psycopg for vectors, and LangGraph takes a plain PostgreSQL connection string for checkpoints. URL-encode special characters in passwords. R2 derives its endpoint from the account ID unless `CLOUDFLARE_R2_ENDPOINT_URL` is set.

4. Install dependencies, apply migrations, and start the API.

```powershell
uv sync --locked --dev
$env:DEBUG = 'false'
uv run --no-sync alembic upgrade head
uv run --no-sync uvicorn app.main:app --reload --port 8000
```

Setting `DEBUG` in the current shell also handles environments that already define it as a non-boolean value. Open [Swagger UI](http://localhost:8000/docs) for schemas and endpoint details. `GET /health` checks whether the API can respond.

## API overview

| Area | Routes under `/api/v1` |
| --- | --- |
| Authentication | `POST /auth/register`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /auth/me` |
| Documents | `POST /documents/upload` with multipart field `file`, `GET /documents`, `GET /documents/{document_id}` |
| Conversations | `POST /conversations`, `GET /conversations`, `GET /conversations/document/{document_id}`, `GET/PATCH /conversations/{conversation_id}` |
| Messages | `GET/POST /conversations/{conversation_id}/messages`, `POST /conversations/{conversation_id}/messages/stream` |

## Testing and debugging

```powershell
uv sync --locked --dev
uv run --no-sync python -m pytest -v --cov=app --cov-report=term-missing --cov-report=html
uv run --no-sync python -m pytest tests/test_api.py -x -vv --pdb
```

The automated tests use fake configuration and in-process FastAPI requests. They exercise authentication, schema validation, SSE framing and routing, and a LangGraph ingestion run against a generated PDF. The OCR call and vector store are replaced during the ingestion test. No PostgreSQL instance, R2 credentials, OpenAI key, or Tesseract binary is required to run pytest.

For editor breakpoints, select `backend/.venv/Scripts/python.exe` on Windows. From `backend`, debug the `uvicorn` module with arguments `app.main:app --port 8000`. Use a single process for breakpoints. Start at `app/services/document_service.py` for upload and status transitions, `app/graphs/ingestion/nodes.py` for PDF extraction, or `app/services/chat_service.py` for message persistence and streaming.

| Symptom | What to inspect |
| --- | --- |
| Startup fails before the health endpoint responds | Check `LANGGRAPH_DATABASE_URL`, database reachability, and checkpoint table permissions. Use `uv run --no-sync alembic current` to inspect the application migration revision. |
| Upload fails during extraction | Try a text PDF first, then check Tesseract on PATH and the `eng` language data for scanned pages. |
| Upload fails after validation | Check the R2 endpoint and bucket permissions, the `vector` extension, and the embedding API configuration. |
| Browser requests return 401 | Use `localhost` consistently in both URLs. Check `FRONTEND_URL`, `APP_ENV`, the API base URL, and request cookies in browser DevTools. |
| Chat starts but fails before the final message | Inspect the stream for an `error` event and the matching backend traceback. Check the model API and the document's processing status. |

### Live smoke test

1. Use a development database and bucket. Register in the frontend and upload a text PDF under 20 MB. Confirm the document completes. Upload the same file again and confirm it resolves to the existing document.
2. Create a conversation, ask a question with a known answer, verify its page reference against the original PDF, and refresh the workspace to confirm the messages persist.
3. Repeat with a scanned PDF to verify the real OCR executable. In browser DevTools, inspect the streaming request for `user_message`, `token`, and `done` events on a successful response.
