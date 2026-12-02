import hashlib
from datetime import datetime, timezone
from uuid import uuid4

import jwt
import pytest

from app.core.auth_security import (
    hash_password,
    verify_password,
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_refresh_token,
    settings,
)


def test_password_hashing():
    password = "SecurePassword123!"

    hashed_password = hash_password(password)

    assert hashed_password != password
    assert isinstance(hashed_password, str)


def test_verify_correct_password():
    password = "SecurePassword123!"
    hashed_password = hash_password(password)

    assert verify_password(password, hashed_password) is True


def test_verify_incorrect_password():
    hashed_password = hash_password("CorrectPassword123!")

    assert verify_password(
        "WrongPassword123!",
        hashed_password
    ) is False


def test_create_access_token():
    user_id = uuid4()

    token = create_access_token(user_id)
    payload = decode_token(token)

    assert payload["sub"] == str(user_id)
    assert payload["type"] == "access"
    assert payload["exp"] > payload["iat"]


def test_create_refresh_token():
    user_id = uuid4()

    token, expires_at = create_refresh_token(user_id)
    payload = decode_token(token)

    assert payload["sub"] == str(user_id)
    assert payload["type"] == "refresh"
    assert "jti" in payload
    assert expires_at > datetime.now(timezone.utc)


def test_refresh_tokens_are_unique():
    user_id = uuid4()

    first_token, _ = create_refresh_token(user_id)
    second_token, _ = create_refresh_token(user_id)

    assert first_token != second_token


def test_invalid_token_is_rejected():
    with pytest.raises(jwt.InvalidTokenError):
        decode_token("invalid-token")


def test_expired_token_is_rejected():
    payload = {
        "sub": str(uuid4()),
        "type": "access",
        "exp": 1,
    }

    token = jwt.encode(
        payload,
        settings.jwt_secret_key,
        algorithm=settings.jwt_algorithm,
    )

    with pytest.raises(jwt.ExpiredSignatureError):
        decode_token(token)


def test_hash_refresh_token():
    token = "sample-refresh-token"

    result = hash_refresh_token(token)

    expected = hashlib.sha256(
        token.encode("utf-8")
    ).hexdigest()

    assert result == expected
    assert len(result) == 64