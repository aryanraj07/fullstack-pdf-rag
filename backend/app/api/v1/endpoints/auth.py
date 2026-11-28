
from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    Response,
    Request,
)

from sqlalchemy.ext.asyncio import AsyncSession

from app.db.database import get_db
from app.schemas.auth import (
    RegisterRequest,
    LoginRequest,
    AuthResponse,
    UserResponse,
    MessageResponse,
)
from app.services.auth_service import AuthService, AuthError
from app.config import get_settings

settings = get_settings()
from app.dependencies.auth import get_current_user
from app.db.models.user import User


router = APIRouter(prefix="/auth", tags=["Authentication"])



def set_refresh_cookie(response: Response, token: str):

    response.set_cookie(
        key="refresh_token",
        value=token,
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
        max_age=settings.refresh_token_expire_days * 24 * 60 * 60,
        path="/api/v1/auth",
    )    
def set_access_cookie(response: Response, access_token: str):

    response.set_cookie(
    key="access_token",
    value=access_token,
    httponly=True,
    secure=settings.COOKIE_SECURE,
    samesite=settings.COOKIE_SAMESITE,
    max_age=settings.access_token_expire_minutes * 60,
    path="/",
    )    
    



def clear_auth_cookies(response: Response):
    response.delete_cookie(
        key="access_token",
        path="/",
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
    )

    response.delete_cookie(
        key="refresh_token",
        path="/api/v1/auth",
        httponly=True,
        secure=settings.COOKIE_SECURE,
        samesite=settings.COOKIE_SAMESITE,
    )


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


        set_access_cookie(response, access_token)
        set_refresh_cookie(response, refresh_token)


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

        set_access_cookie(response, access_token)
        set_refresh_cookie(response, refresh_token)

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

        set_access_cookie(response, access_token)
        set_refresh_cookie(response, new_refresh_token)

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
