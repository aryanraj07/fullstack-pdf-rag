
import uuid

from datetime import datetime, timezone

import jwt

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.db.models.user import User
from app.db.models.refresh_token import RefreshToken

from app.core.auth_security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_refresh_token,
)


class AuthError(Exception):
    def __init__(self, message: str, status_code: int = 400):
        self.message = message
        self.status_code = status_code
        super().__init__(message)


class AuthService:

    @staticmethod
    async def create_token_pair(
        db: AsyncSession,
        user: User
    ) -> tuple[str, str]:

        access_token = create_access_token(user.id)

        refresh_token, expires_at = create_refresh_token(user.id)

        refresh_record = RefreshToken(
            user_id=user.id,
            token_hash=hash_refresh_token(refresh_token),
            expires_at=expires_at
        )

        db.add(refresh_record)

        return access_token, refresh_token

    @staticmethod
    async def register(
        db: AsyncSession,
        email: str,
        password: str,
        full_name: str | None = None
    ):

        normalized_email = email.strip().lower()

        existing_user = await db.scalar(
            select(User).where(User.email == normalized_email)
        )

        if existing_user:
            raise AuthError("Email is already registered", 409)

        user = User(
            email=normalized_email,
            full_name=full_name,
            password_hash=hash_password(password)
        )

        db.add(user)

        try:
            await db.flush()

            access_token, refresh_token = (
                await AuthService.create_token_pair(db, user)
            )

            await db.commit()
            await db.refresh(user)

            return user, access_token, refresh_token

        except Exception:
            await db.rollback()
            raise

    @staticmethod
    async def login(
        db: AsyncSession,
        email: str,
        password: str
    ):

        normalized_email = email.strip().lower()

        user = await db.scalar(
            select(User).where(User.email == normalized_email)
        )

        if not user or not verify_password(
            password,
            user.password_hash
        ):
            raise AuthError("Invalid email or password", 401)

        if not user.is_active:
            raise AuthError("Account is inactive", 403)

        try:
            access_token, refresh_token = (
                await AuthService.create_token_pair(db, user)
            )

            await db.commit()

            return user, access_token, refresh_token

        except Exception:
            await db.rollback()
            raise

    @staticmethod
    async def refresh(
        db: AsyncSession,
        raw_refresh_token: str
    ):

        try:
            payload = decode_token(raw_refresh_token)

            if payload.get("type") != "refresh":
                raise AuthError("Invalid refresh token", 401)

            user_id = uuid.UUID(payload["sub"])

        except AuthError:
            raise
        except (jwt.InvalidTokenError, ValueError, KeyError):
            raise AuthError("Invalid or expired refresh token", 401)

        token_hash = hash_refresh_token(raw_refresh_token)

        refresh_record = await db.scalar(
            select(RefreshToken)
            .where(RefreshToken.token_hash == token_hash)
            .with_for_update()
        )

        now = datetime.now(timezone.utc)

        if (
            not refresh_record
            or refresh_record.revoked_at is not None
            or refresh_record.expires_at <= now
            or refresh_record.user_id != user_id
        ):
            raise AuthError("Refresh token is expired or revoked", 401)

        user = await db.get(User, user_id)

        if not user or not user.is_active:
            raise AuthError("User not found or inactive", 401)

        try:
            # Revoke the old refresh token.
            refresh_record.revoked_at = now

            # Generate a new pair.
            access_token, new_refresh_token = (
                await AuthService.create_token_pair(db, user)
            )

            await db.commit()

            return user, access_token, new_refresh_token

        except Exception:
            await db.rollback()
            raise

    @staticmethod
    async def logout(
        db: AsyncSession,
        raw_refresh_token: str
    ):

        token_hash = hash_refresh_token(raw_refresh_token)

        refresh_record = await db.scalar(
            select(RefreshToken)
            .where(RefreshToken.token_hash == token_hash)
            .with_for_update()
        )

        if refresh_record and refresh_record.revoked_at is None:
            refresh_record.revoked_at = datetime.now(timezone.utc)
            await db.commit()

        return True

    @staticmethod
    async def get_user_by_id(
        db: AsyncSession,
        user_id: uuid.UUID
    ):

        user = await db.get(User, user_id)

        if not user or not user.is_active:
            raise AuthError("User not found or inactive", 401)

        return user
