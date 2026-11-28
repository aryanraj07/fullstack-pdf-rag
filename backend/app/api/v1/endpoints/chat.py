from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    Request,
    status,
)

from fastapi.responses import StreamingResponse

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.db.models.user import User

from app.dependencies.auth import get_current_user

from app.services.chat_service import ChatService

from app.schemas.chat import (
    ChatRequest,
    ChatResponse,
)


router = APIRouter(
    prefix="/conversations",
    tags=["Chat"],
)


def get_chat_service(
    request: Request,
    db: AsyncSession = Depends(get_db),
) -> ChatService:

    return ChatService(
        db=db,
        agent=request.app.state.production_agent,
    )


# ----------------------------------------
# Non-streaming endpoint
# ----------------------------------------

@router.post(
    "/{conversation_id}/messages",
    response_model=ChatResponse,
    status_code=status.HTTP_201_CREATED,
)
async def send_message(
    conversation_id: UUID,
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    service: ChatService = Depends(get_chat_service),
):

    return await service.ask_question(
        conversation_id=conversation_id,
        user_id=current_user.id,
        query=payload.query,
    )


# ----------------------------------------
# Streaming endpoint
# ----------------------------------------

@router.post(
    "/{conversation_id}/messages/stream",
    response_class=StreamingResponse,
)
async def stream_message(
    conversation_id: UUID,
    payload: ChatRequest,
    current_user: User = Depends(get_current_user),
    service: ChatService = Depends(get_chat_service),
):

    stream = await service.stream_question(
        conversation_id=conversation_id,
        user_id=current_user.id,
        query=payload.query,
    )

    return StreamingResponse(
        stream,
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no",
        },
    )