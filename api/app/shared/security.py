"""Security utilities for authentication and authorization."""

import base64
import secrets
from datetime import UTC, datetime, timedelta
from typing import Any

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from jose import jwt
from passlib.context import CryptContext

from ..config import settings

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


def create_access_token(
    data: dict[str, Any], expires_delta: timedelta | None = None
) -> str:
    """Create a JWT access token."""
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.now(UTC) + expires_delta
    else:
        expire = datetime.now(UTC) + timedelta(
            minutes=settings.access_token_expire_minutes
        )
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(
        to_encode, settings.jwt_secret_key, algorithm=settings.jwt_algorithm
    )
    return encoded_jwt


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
