from fastapi import APIRouter

from app.api.v1.endpoints import document, chat,conversation,auth


api_router = APIRouter()

api_router.include_router(document.router)
api_router.include_router(chat.router)
api_router.include_router(conversation.router)
api_router.include_router(auth.router)