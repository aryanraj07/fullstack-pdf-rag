from uuid import UUID

from fastapi import (
    APIRouter,
    Depends,
    Query,
    status,
)

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.db.models.user import User

from app.dependencies.auth import get_current_user

from app.services.conversation_service import (
    ConversationService,
)

from app.schemas.conversation import (
    ConversationCreate,
    ConversationUpdate,
    ConversationResponse,
    MessageResponse,
)


router = APIRouter(
    prefix="/conversations",
    tags=["Conversations"],
)


def get_conversation_service(
    db: AsyncSession = Depends(get_db),
) -> ConversationService:

    return ConversationService(db)


# ----------------------------------------
# Create a new conversation
# ----------------------------------------

@router.post(
    "",
    response_model=ConversationResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_conversation(
    payload: ConversationCreate,
    current_user: User = Depends(get_current_user),
    service: ConversationService = Depends(
        get_conversation_service
    ),
):

    return await service.create_conversation(
        user_id=current_user.id,
        document_id=payload.document_id,
        title=payload.title,
    )


# ----------------------------------------
# Get all user conversations
# ----------------------------------------

@router.get(
    "",
    response_model=list[ConversationResponse],
)
async def get_conversations(
    current_user: User = Depends(get_current_user),
    service: ConversationService = Depends(
        get_conversation_service
    ),
):

    return await service.get_user_conversations(
        user_id=current_user.id,
    )


# ----------------------------------------
# Get all conversations for a document
# ----------------------------------------

@router.get(
    "/document/{document_id}",
    response_model=list[ConversationResponse],
)
async def get_document_conversations(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    service: ConversationService = Depends(
        get_conversation_service
    ),
):

    return await service.get_document_conversations(
        document_id=document_id,
        user_id=current_user.id,
    )


# ----------------------------------------
# Get conversation by ID
# ----------------------------------------

@router.get(
    "/{conversation_id}",
    response_model=ConversationResponse,
)
async def get_conversation(
    conversation_id: UUID,
    current_user: User = Depends(get_current_user),
    service: ConversationService = Depends(
        get_conversation_service
    ),
):

    return await service.get_conversation(
        conversation_id=conversation_id,
        user_id=current_user.id,
    )


# ----------------------------------------
# Get conversation messages
# ----------------------------------------

@router.get(
    "/{conversation_id}/messages",
    response_model=list[MessageResponse],
)
async def get_conversation_messages(
    conversation_id: UUID,
    limit: int = Query(
        default=50,
        ge=1,
        le=100,
    ),
    offset: int = Query(
        default=0,
        ge=0,
    ),
    current_user: User = Depends(get_current_user),
    service: ConversationService = Depends(
        get_conversation_service
    ),
):

    return await service.get_messages(
        conversation_id=conversation_id,
        user_id=current_user.id,
        limit=limit,
        offset=offset,
    )


# ----------------------------------------
# Update conversation title
# ----------------------------------------

@router.patch(
    "/{conversation_id}",
    response_model=ConversationResponse,
)
async def update_conversation_title(
    conversation_id: UUID,
    payload: ConversationUpdate,
    current_user: User = Depends(get_current_user),
    service: ConversationService = Depends(
        get_conversation_service
    ),
):

    return await service.update_title(
        conversation_id=conversation_id,
        user_id=current_user.id,
        title=payload.title,
    )