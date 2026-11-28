
import uuid

import jwt

from fastapi import Depends, HTTPException,Cookie
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.core.auth_security import decode_token
from app.services.auth_service import AuthService, AuthError


bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
        
    access_token:str|None =Cookie(default=None),
    db: AsyncSession = Depends(get_db)
):

    if not access_token:
        raise HTTPException(
            status_code=401,
            detail="Not authenticated"
        )

    try:
        payload = decode_token(access_token)

        if payload.get("type") != "access":
            raise HTTPException(
                status_code=401,
                detail="Invalid access token"
            )

        user_id = uuid.UUID(payload["sub"])

    except HTTPException:
        raise
    except (jwt.InvalidTokenError, ValueError, KeyError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired access token"
        )

    try:
        return await AuthService.get_user_by_id(db, user_id)

    except AuthError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.message
        )
