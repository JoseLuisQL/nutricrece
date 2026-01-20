"""Security utilities for authentication and authorization."""

import base64
import secrets
import uuid
from datetime import UTC, datetime, timedelta
from typing import Annotated, Any

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from ..config import settings
from ..database import get_db

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a password against a hash."""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Hash a password."""
    return pwd_context.hash(password)


def hash_password(password: str) -> str:
    """Hash a password using bcrypt.

    This is an alias for get_password_hash for consistency with the API.
    """
    return get_password_hash(password)


oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/v1/auth/login")


def create_access_token(
    data: dict[str, Any], expires_delta: timedelta | None = None
) -> str:
    """Create a JWT access token.

    Args:
        data: The data to encode in the token. Should include "sub" with user ID.
        expires_delta: Optional custom expiration time.

    Returns:
        The encoded JWT access token.
    """
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(UTC) + expires_delta
    else:
        expire = datetime.now(UTC) + timedelta(
            minutes=settings.access_token_expire_minutes
        )
    to_encode.update({"exp": expire, "type": "access"})
    encoded_jwt = jwt.encode(
        to_encode, settings.jwt_secret_key, algorithm=settings.jwt_algorithm
    )
    return encoded_jwt


def create_refresh_token(
    data: dict[str, Any], expires_delta: timedelta | None = None
) -> str:
    """Create a JWT refresh token.

    Args:
        data: The data to encode in the token. Should include "sub" with user ID.
        expires_delta: Optional custom expiration time.

    Returns:
        The encoded JWT refresh token.
    """
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(UTC) + expires_delta
    else:
        expire = datetime.now(UTC) + timedelta(days=settings.refresh_token_expire_days)
    # Add a unique jti (JWT ID) for refresh token tracking and revocation
    to_encode.update({"exp": expire, "type": "refresh", "jti": str(uuid.uuid4())})
    encoded_jwt = jwt.encode(
        to_encode, settings.jwt_secret_key, algorithm=settings.jwt_algorithm
    )
    return encoded_jwt


def verify_token(token: str, token_type: str = "access") -> dict[str, Any]:
    """Verify and decode a JWT token.

    Args:
        token: The JWT token to verify.
        token_type: Expected token type ("access" or "refresh").

    Returns:
        The decoded token payload.

    Raises:
        HTTPException: If the token is invalid, expired, or wrong type.
    """
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(
            token, settings.jwt_secret_key, algorithms=[settings.jwt_algorithm]
        )
        # Verify token type
        if payload.get("type") != token_type:
            raise credentials_exception
        # Verify subject exists
        if payload.get("sub") is None:
            raise credentials_exception
        return payload
    except JWTError:
        raise credentials_exception


async def get_current_user(
    token: Annotated[str, Depends(oauth2_scheme)],
    db: Annotated[AsyncSession, Depends(get_db)],
) -> Any:
    """Dependency to get the current authenticated user.

    Args:
        token: The JWT access token from the Authorization header.
        db: Database session.

    Returns:
        The User model instance for the authenticated user.

    Raises:
        HTTPException: If the token is invalid or user doesn't exist.
    """
    # Import here to avoid circular imports
    from ..models.user import User

    payload = verify_token(token, token_type="access")
    user_id = payload.get("sub")

    result = await db.execute(select(User).where(User.id == uuid.UUID(user_id)))
    user = result.scalar_one_or_none()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Inactive user",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if user.deleted_at is not None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User has been deleted",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user


def _get_encryption_key() -> bytes:
    """Get the AES-256 encryption key from settings.

    The key must be exactly 32 bytes for AES-256.
    If the configured key is shorter, it will be padded.
    If longer, it will be truncated.
    """
    key = settings.encryption_key.encode("utf-8")
    # Ensure the key is exactly 32 bytes for AES-256
    if len(key) < 32:
        key = key.ljust(32, b"\0")
    elif len(key) > 32:
        key = key[:32]
    return key


def encrypt_data(plaintext: str) -> str:
    """Encrypt data using AES-256-GCM.

    Args:
        plaintext: The data to encrypt.

    Returns:
        Base64-encoded ciphertext with nonce prepended.
        Format: base64(nonce + ciphertext)
    """
    key = _get_encryption_key()
    aesgcm = AESGCM(key)

    # Generate a random 12-byte nonce (recommended for GCM)
    nonce = secrets.token_bytes(12)

    # Encrypt the data
    ciphertext = aesgcm.encrypt(nonce, plaintext.encode("utf-8"), None)

    # Prepend nonce to ciphertext and encode as base64
    encrypted_data = nonce + ciphertext
    return base64.b64encode(encrypted_data).decode("utf-8")


def decrypt_data(encrypted_text: str) -> str:
    """Decrypt data that was encrypted with encrypt_data.

    Args:
        encrypted_text: Base64-encoded ciphertext with nonce prepended.

    Returns:
        The decrypted plaintext.

    Raises:
        ValueError: If decryption fails (invalid key, corrupted data, etc.)
    """
    key = _get_encryption_key()
    aesgcm = AESGCM(key)

    # Decode from base64
    encrypted_data = base64.b64decode(encrypted_text)

    # Extract nonce (first 12 bytes) and ciphertext
    nonce = encrypted_data[:12]
    ciphertext = encrypted_data[12:]

    # Decrypt the data
    try:
        plaintext = aesgcm.decrypt(nonce, ciphertext, None)
        return plaintext.decode("utf-8")
    except Exception as e:
        raise ValueError(f"Decryption failed: {e}") from e


async def require_admin(
    current_user: Annotated[Any, Depends(get_current_user)],
) -> Any:
    """Dependency that requires the current user to be an admin.

    Args:
        current_user: The authenticated user from get_current_user.

    Returns:
        The User model instance if the user is an admin.

    Raises:
        HTTPException: If the user is not an admin.
    """
    # Import here to avoid circular imports
    from ..models.user import UserRole

    if current_user.role != UserRole.admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin access required",
        )

    return current_user
