
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response,
    Request,
)

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.core.auth_cookie import set_auth_cookies,clear_auth_cookies
from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    AuthResponse,
    UserResponse,
    MessageResponse,
)
from app.services.auth_service import AuthService, AuthError
from app.config import settings


from app.dependencies.auth import get_current_user
from app.db.models.user import User


router = APIRouter(prefix="/auth", tags=["Authentication"])

@router.post("/register", response_model=AuthResponse, status_code=201)
async def register(
    data: RegisterRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
):

    try:
        user, access_token, refresh_token = await AuthService.register(
            db=db,
            email=str(data.email),
            password=data.password,
            full_name=data.full_name,
        )


        set_auth_cookies(response,access_token,refresh_token)
        return AuthResponse(
            user=user
        )

    except AuthError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.message
        )


@router.post("/login", response_model=AuthResponse)
async def login(
    data: LoginRequest,
    response: Response,
    db: AsyncSession = Depends(get_db),
):

    try:
        user, access_token, refresh_token = await AuthService.login(
            db=db,
            email=str(data.email),
            password=data.password,
        )

        set_auth_cookies(response,access_token,refresh_token)

        return AuthResponse(
            user=user
        )

    except AuthError as exc:
        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.message
        )


@router.post("/refresh", response_model=AuthResponse)
async def refresh(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):

    refresh_token = request.cookies.get("refresh_token")

    if not refresh_token:
        raise HTTPException(
            status_code=401,
            detail="Refresh token missing"
        )

    try:
        user, access_token, new_refresh_token = (
            await AuthService.refresh(db, refresh_token)
        )

        set_auth_cookies(response,access_token,refresh_token)

        return AuthResponse(user=user)
            
            
        
    except AuthError as exc:
        clear_auth_cookies(response)

        raise HTTPException(
            status_code=exc.status_code,
            detail=exc.message
        )


@router.post("/logout", response_model=MessageResponse)
async def logout(
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):

    refresh_token = request.cookies.get("refresh_token")

    if refresh_token:
        await AuthService.logout(db, refresh_token)

    clear_auth_cookies(response)

    return MessageResponse(message="Logged out successfully")


@router.get("/me", response_model=UserResponse)
async def get_me(
    current_user: User = Depends(get_current_user),
):
    return current_user
