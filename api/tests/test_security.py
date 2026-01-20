"""Tests for security utilities."""

from datetime import timedelta

import pytest
from fastapi import HTTPException

from app.config import settings
from app.shared.security import (
    create_access_token,
    create_refresh_token,
    decrypt_data,
    encrypt_data,
    get_password_hash,
    hash_password,
    verify_password,
    verify_token,
)


class TestPasswordHashing:
    """Tests for password hashing functions."""

    def test_hash_password_returns_hash(self):
        """Test that hash_password returns a bcrypt hash."""
        password = "my_secure_password"
        hashed = hash_password(password)

        assert hashed is not None
        assert hashed != password
        assert hashed.startswith("$2b$")  # bcrypt prefix

    def test_get_password_hash_returns_hash(self):
        """Test that get_password_hash returns a bcrypt hash."""
        password = "another_password"
        hashed = get_password_hash(password)

        assert hashed is not None
        assert hashed != password
        assert hashed.startswith("$2b$")

    def test_hash_password_is_alias_for_get_password_hash(self):
        """Test that hash_password produces same format as get_password_hash."""
        password = "test_password"
        hash1 = hash_password(password)
        hash2 = get_password_hash(password)

        # Both should be valid bcrypt hashes (different due to salt)
        assert hash1.startswith("$2b$")
        assert hash2.startswith("$2b$")

    def test_verify_password_success(self):
        """Test that verify_password returns True for correct password."""
        password = "correct_password"
        hashed = hash_password(password)

        assert verify_password(password, hashed) is True

    def test_verify_password_failure(self):
        """Test that verify_password returns False for incorrect password."""
        password = "correct_password"
        wrong_password = "wrong_password"
        hashed = hash_password(password)

        assert verify_password(wrong_password, hashed) is False

    def test_different_passwords_produce_different_hashes(self):
        """Test that different passwords produce different hashes."""
        password1 = "password1"
        password2 = "password2"
        hash1 = hash_password(password1)
        hash2 = hash_password(password2)

        assert hash1 != hash2

    def test_same_password_produces_different_hashes_due_to_salt(self):
        """Test that same password produces different hashes due to random salt."""
        password = "same_password"
        hash1 = hash_password(password)
        hash2 = hash_password(password)

        # Both hashes are different due to random salt
        assert hash1 != hash2
        # But both should verify correctly
        assert verify_password(password, hash1) is True
        assert verify_password(password, hash2) is True


class TestEncryption:
    """Tests for AES-256 encryption functions."""

    def test_encrypt_data_returns_base64_string(self):
        """Test that encrypt_data returns a base64 encoded string."""
        plaintext = "sensitive data"
        encrypted = encrypt_data(plaintext)

        assert encrypted is not None
        assert isinstance(encrypted, str)
        # Should be valid base64
        import base64

        try:
            base64.b64decode(encrypted)
        except Exception:
            pytest.fail("encrypt_data did not return valid base64")

    def test_encrypt_data_produces_different_ciphertexts(self):
        """Test that encrypting same data produces different ciphertexts."""
        plaintext = "same data"
        encrypted1 = encrypt_data(plaintext)
        encrypted2 = encrypt_data(plaintext)

        # Different due to random nonce
        assert encrypted1 != encrypted2

    def test_decrypt_data_recovers_plaintext(self):
        """Test that decrypt_data correctly recovers the original plaintext."""
        plaintext = "secret message"
        encrypted = encrypt_data(plaintext)
        decrypted = decrypt_data(encrypted)

        assert decrypted == plaintext

    def test_encrypt_decrypt_roundtrip_various_data(self):
        """Test encrypt/decrypt roundtrip with various data types."""
        test_cases = [
            "simple text",
            "text with numbers 12345",
            "special chars !@#$%^&*()",
            "unicode: \u00e9\u00e0\u00fc\u00f1\u00f8",
            "emoji: \\U0001f600\\U0001f389\\U0001f680",
            '{"json": "data", "number": 42}',
            "a" * 1000,  # Long string
            "",  # Empty string
        ]

        for original in test_cases:
            encrypted = encrypt_data(original)
            decrypted = decrypt_data(encrypted)
            assert decrypted == original, f"Failed for: {original[:50]}"

    def test_decrypt_data_with_invalid_base64_raises_error(self):
        """Test that decrypt_data raises error for invalid base64."""
        with pytest.raises(Exception):
            decrypt_data("not valid base64!!!")

    def test_decrypt_data_with_tampered_data_raises_error(self):
        """Test that decrypt_data raises ValueError for tampered data."""
        plaintext = "original data"
        encrypted = encrypt_data(plaintext)

        # Tamper with the encrypted data
        import base64

        encrypted_bytes = bytearray(base64.b64decode(encrypted))
        encrypted_bytes[-1] ^= 0xFF  # Flip bits in last byte
        tampered = base64.b64encode(bytes(encrypted_bytes)).decode("utf-8")

        with pytest.raises(ValueError, match="Decryption failed"):
            decrypt_data(tampered)

    def test_decrypt_data_with_short_data_raises_error(self):
        """Test that decrypt_data handles too-short data gracefully."""
        import base64

        # Less than 12 bytes (nonce length)
        short_data = base64.b64encode(b"short").decode("utf-8")

        with pytest.raises(Exception):
            decrypt_data(short_data)


class TestJWT:
    """Tests for JWT token functions."""

    def test_create_access_token_returns_valid_jwt(self):
        """Test that create_access_token returns a valid JWT string."""
        data = {"sub": "user-123"}
        token = create_access_token(data)

        assert token is not None
        assert isinstance(token, str)
        assert len(token.split(".")) == 3  # JWT has 3 parts

    def test_create_access_token_with_custom_expiration(self):
        """Test that create_access_token respects custom expiration."""
        data = {"sub": "user-123"}
        custom_expiry = timedelta(hours=2)
        token = create_access_token(data, expires_delta=custom_expiry)

        payload = verify_token(token, token_type="access")
        assert payload["sub"] == "user-123"
        assert payload["type"] == "access"

    def test_create_access_token_includes_type(self):
        """Test that access tokens include type=access."""
        data = {"sub": "user-456"}
        token = create_access_token(data)

        payload = verify_token(token, token_type="access")
        assert payload["type"] == "access"

    def test_create_refresh_token_returns_valid_jwt(self):
        """Test that create_refresh_token returns a valid JWT string."""
        data = {"sub": "user-789"}
        token = create_refresh_token(data)

        assert token is not None
        assert isinstance(token, str)
        assert len(token.split(".")) == 3  # JWT has 3 parts

    def test_create_refresh_token_includes_jti(self):
        """Test that refresh tokens include a unique jti."""
        data = {"sub": "user-123"}
        token1 = create_refresh_token(data)
        token2 = create_refresh_token(data)

        payload1 = verify_token(token1, token_type="refresh")
        payload2 = verify_token(token2, token_type="refresh")

        assert "jti" in payload1
        assert "jti" in payload2
        assert payload1["jti"] != payload2["jti"]  # Different jti for each token

    def test_create_refresh_token_includes_type(self):
        """Test that refresh tokens include type=refresh."""
        data = {"sub": "user-123"}
        token = create_refresh_token(data)

        payload = verify_token(token, token_type="refresh")
        assert payload["type"] == "refresh"

    def test_verify_token_access_success(self):
        """Test that verify_token correctly validates access tokens."""
        data = {"sub": "user-123", "extra": "data"}
        token = create_access_token(data)

        payload = verify_token(token, token_type="access")

        assert payload["sub"] == "user-123"
        assert payload["extra"] == "data"
        assert "exp" in payload

    def test_verify_token_refresh_success(self):
        """Test that verify_token correctly validates refresh tokens."""
        data = {"sub": "user-456"}
        token = create_refresh_token(data)

        payload = verify_token(token, token_type="refresh")

        assert payload["sub"] == "user-456"
        assert payload["type"] == "refresh"

    def test_verify_token_wrong_type_raises_error(self):
        """Test that verify_token raises error for wrong token type."""
        data = {"sub": "user-123"}
        access_token = create_access_token(data)
        refresh_token = create_refresh_token(data)

        # Access token verified as refresh should fail
        with pytest.raises(HTTPException) as exc_info:
            verify_token(access_token, token_type="refresh")
        assert exc_info.value.status_code == 401

        # Refresh token verified as access should fail
        with pytest.raises(HTTPException) as exc_info:
            verify_token(refresh_token, token_type="access")
        assert exc_info.value.status_code == 401

    def test_verify_token_invalid_token_raises_error(self):
        """Test that verify_token raises error for invalid tokens."""
        with pytest.raises(HTTPException) as exc_info:
            verify_token("invalid.token.here", token_type="access")
        assert exc_info.value.status_code == 401

    def test_verify_token_missing_sub_raises_error(self):
        """Test that verify_token raises error if sub is missing."""
        from jose import jwt as jose_jwt

        # Create a token without sub
        token = jose_jwt.encode(
            {"type": "access", "exp": 9999999999},
            settings.jwt_secret_key,
            algorithm=settings.jwt_algorithm,
        )

        with pytest.raises(HTTPException) as exc_info:
            verify_token(token, token_type="access")
        assert exc_info.value.status_code == 401

    def test_verify_token_expired_raises_error(self):
        """Test that verify_token raises error for expired tokens."""
        # Create an already-expired token
        data = {"sub": "user-123"}
        expired_delta = timedelta(seconds=-1)
        token = create_access_token(data, expires_delta=expired_delta)

        with pytest.raises(HTTPException) as exc_info:
            verify_token(token, token_type="access")
        assert exc_info.value.status_code == 401

    def test_access_and_refresh_tokens_are_different(self):
        """Test that access and refresh tokens are different for same data."""
        data = {"sub": "user-123"}
        access_token = create_access_token(data)
        refresh_token = create_refresh_token(data)

        assert access_token != refresh_token
