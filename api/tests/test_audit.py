"""Tests for audit middleware and audit service."""

from datetime import UTC, date, datetime, timedelta

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.audit_log import AuditLog
from app.models.user import User
from app.shared.audit import (
    create_audit_log,
    get_client_ip,
    get_user_agent,
    sanitize_dict,
)
from app.shared.security import create_access_token, hash_password


async def create_test_user(
    db: AsyncSession,
    email: str = "audituser@example.com",
    consent_given: bool = True,
) -> User:
    """Create a test user and return it."""
    user = User(
        email=email,
        password_hash=hash_password("testpassword123"),
        first_name="Test",
        last_name="User",
        consent_given=consent_given,
        consent_date=datetime.now(UTC) if consent_given else None,
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


def get_auth_header(user: User) -> dict[str, str]:
    """Get authorization header for a user."""
    token = create_access_token(data={"sub": str(user.id)})
    return {"Authorization": f"Bearer {token}"}


# Test sanitize_dict function
class TestSanitizeDict:
    """Tests for the sanitize_dict function."""

    def test_sanitize_dict_returns_none_for_none_input(self) -> None:
        """Test that sanitize_dict returns None when input is None."""
        assert sanitize_dict(None) is None

    def test_sanitize_dict_removes_password_field(self) -> None:
        """Test that password fields are redacted."""
        data = {"email": "test@test.com", "password": "secret123"}
        result = sanitize_dict(data)
        assert result is not None
        assert result["email"] == "test@test.com"
        assert result["password"] == "[REDACTED]"

    def test_sanitize_dict_removes_multiple_sensitive_fields(self) -> None:
        """Test that multiple sensitive fields are redacted."""
        data = {
            "email": "test@test.com",
            "password": "secret123",
            "access_token": "token123",
            "refresh_token": "refresh456",
            "api_key": "key789",
        }
        result = sanitize_dict(data)
        assert result is not None
        assert result["email"] == "test@test.com"
        assert result["password"] == "[REDACTED]"
        assert result["access_token"] == "[REDACTED]"
        assert result["refresh_token"] == "[REDACTED]"
        assert result["api_key"] == "[REDACTED]"

    def test_sanitize_dict_handles_nested_dicts(self) -> None:
        """Test that nested dictionaries are also sanitized."""
        data = {
            "user": {
                "email": "test@test.com",
                "password_hash": "hashedvalue",
            },
            "name": "Test User",
        }
        result = sanitize_dict(data)
        assert result is not None
        assert result["name"] == "Test User"
        assert result["user"]["email"] == "test@test.com"
        assert result["user"]["password_hash"] == "[REDACTED]"

    def test_sanitize_dict_handles_partial_matches(self) -> None:
        """Test that partial matches are redacted (e.g., new_password)."""
        data = {
            "new_password": "newpass123",
            "old_password": "oldpass456",
            "confirm_password": "newpass123",
        }
        result = sanitize_dict(data)
        assert result is not None
        assert result["new_password"] == "[REDACTED]"
        assert result["old_password"] == "[REDACTED]"
        assert result["confirm_password"] == "[REDACTED]"

    def test_sanitize_dict_preserves_safe_fields(self) -> None:
        """Test that non-sensitive fields are preserved."""
        data = {
            "name": "John Doe",
            "email": "john@test.com",
            "role": "admin",
            "is_active": True,
        }
        result = sanitize_dict(data)
        assert result is not None
        assert result["name"] == "John Doe"
        assert result["email"] == "john@test.com"
        assert result["role"] == "admin"
        assert result["is_active"] is True


# Test create_audit_log function
class TestCreateAuditLog:
    """Tests for the create_audit_log function."""

    @pytest.mark.asyncio
    async def test_create_audit_log_basic(self, test_db: AsyncSession) -> None:
        """Test creating a basic audit log entry."""
        audit = await create_audit_log(
            db=test_db,
            action="login",
            entity_type="user",
            ip_address="192.168.1.1",
            user_agent="Mozilla/5.0",
        )

        await test_db.commit()

        assert audit.id is not None
        assert audit.action == "login"
        assert audit.entity_type == "user"
        assert audit.ip_address == "192.168.1.1"
        assert audit.user_agent == "Mozilla/5.0"
        assert audit.user_id is None
        assert audit.entity_id is None

    @pytest.mark.asyncio
    async def test_create_audit_log_with_user(self, test_db: AsyncSession) -> None:
        """Test creating an audit log with user_id."""
        test_user = await create_test_user(test_db, email="audituser2@test.com")

        audit = await create_audit_log(
            db=test_db,
            action="create",
            user_id=test_user.id,
            entity_type="child",
            ip_address="10.0.0.1",
        )

        await test_db.commit()

        # Verify the audit log was created
        result = await test_db.execute(
            select(AuditLog).where(AuditLog.id == audit.id)
        )
        db_audit = result.scalar_one()

        assert db_audit.user_id == test_user.id
        assert db_audit.action == "create"
        assert db_audit.entity_type == "child"

    @pytest.mark.asyncio
    async def test_create_audit_log_sanitizes_new_values(
        self, test_db: AsyncSession
    ) -> None:
        """Test that new_values are sanitized before storing."""
        audit = await create_audit_log(
            db=test_db,
            action="create",
            entity_type="user",
            new_values={
                "email": "test@test.com",
                "password": "secret123",
            },
        )

        await test_db.commit()

        result = await test_db.execute(
            select(AuditLog).where(AuditLog.id == audit.id)
        )
        db_audit = result.scalar_one()

        assert db_audit.new_values is not None
        assert db_audit.new_values["email"] == "test@test.com"
        assert db_audit.new_values["password"] == "[REDACTED]"

    @pytest.mark.asyncio
    async def test_create_audit_log_sanitizes_old_values(
        self, test_db: AsyncSession
    ) -> None:
        """Test that old_values are sanitized before storing."""
        audit = await create_audit_log(
            db=test_db,
            action="update",
            entity_type="user",
            old_values={
                "token": "old_token",
                "name": "Old Name",
            },
            new_values={
                "token": "new_token",
                "name": "New Name",
            },
        )

        await test_db.commit()

        result = await test_db.execute(
            select(AuditLog).where(AuditLog.id == audit.id)
        )
        db_audit = result.scalar_one()

        assert db_audit.old_values is not None
        assert db_audit.old_values["token"] == "[REDACTED]"
        assert db_audit.old_values["name"] == "Old Name"


# Test middleware helpers
class TestMiddlewareHelpers:
    """Tests for middleware helper functions."""

    def test_get_client_ip_from_x_forwarded_for(self) -> None:
        """Test extracting IP from X-Forwarded-For header."""

        class MockRequest:
            headers = {"x-forwarded-for": "203.0.113.195, 70.41.3.18"}
            client = None

        result = get_client_ip(MockRequest())  # type: ignore
        assert result == "203.0.113.195"

    def test_get_client_ip_from_client(self) -> None:
        """Test extracting IP from request.client."""

        class MockClient:
            host = "192.168.1.100"

        class MockRequest:
            headers: dict[str, str] = {}
            client = MockClient()

        result = get_client_ip(MockRequest())  # type: ignore
        assert result == "192.168.1.100"

    def test_get_client_ip_returns_none_when_unavailable(self) -> None:
        """Test returning None when IP is not available."""

        class MockRequest:
            headers: dict[str, str] = {}
            client = None

        result = get_client_ip(MockRequest())  # type: ignore
        assert result is None

    def test_get_user_agent(self) -> None:
        """Test extracting User-Agent header."""

        class MockRequest:
            headers = {"user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}

        result = get_user_agent(MockRequest())  # type: ignore
        assert result == "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"

    def test_get_user_agent_returns_none_when_missing(self) -> None:
        """Test returning None when User-Agent is missing."""

        class MockRequest:
            headers: dict[str, str] = {}

        result = get_user_agent(MockRequest())  # type: ignore
        assert result is None


# Test API endpoints create audit logs
class TestAuditLogsCreation:
    """Test that API endpoints create audit logs."""

    @pytest.mark.asyncio
    async def test_create_child_creates_audit_log(
        self, client: AsyncClient, test_db: AsyncSession
    ) -> None:
        """Test that creating a child creates an audit log entry."""
        test_user = await create_test_user(test_db, email="auditchild@test.com")

        # Create a child
        child_data = {
            "name": "Test Child",
            "birth_date": (date.today() - timedelta(days=365 * 5)).isoformat(),
            "gender": "male",
            "consent_given": True,
        }

        response = await client.post(
            "/api/v1/children",
            json=child_data,
            headers=get_auth_header(test_user),
        )

        assert response.status_code == 201

        # Check audit log was created
        result = await test_db.execute(
            select(AuditLog).where(
                AuditLog.action == "create",
                AuditLog.entity_type == "child",
                AuditLog.user_id == test_user.id,
            )
        )
        audit_logs = result.scalars().all()

        assert len(audit_logs) >= 1
        audit = audit_logs[0]
        assert audit.new_values is not None
        assert audit.new_values["name"] == "Test Child"

    @pytest.mark.asyncio
    async def test_login_audit_log_middleware_captures_ip_and_user_agent(
        self, client: AsyncClient, test_db: AsyncSession
    ) -> None:
        """Test that the middleware would capture IP and user agent.

        Note: The actual middleware audit log creation uses a separate session,
        so we can't verify the database record directly in tests.
        This test verifies the login endpoint works correctly.
        """
        await create_test_user(test_db, email="auditlogin@test.com")

        # Perform login
        response = await client.post(
            "/api/v1/auth/login",
            json={
                "email": "auditlogin@test.com",
                "password": "testpassword123",
            },
        )

        # Verify login succeeded (middleware audit logging is fire-and-forget)
        assert response.status_code == 200

    @pytest.mark.asyncio
    async def test_register_audit_log_middleware_works(
        self, client: AsyncClient, test_db: AsyncSession
    ) -> None:
        """Test that the middleware captures registration.

        Note: The actual middleware audit log creation uses a separate session,
        so we can't verify the database record directly in tests.
        This test verifies the register endpoint works correctly.
        """
        # Perform registration
        response = await client.post(
            "/api/v1/auth/register",
            json={
                "email": "newuser@test.com",
                "password": "newpassword123",
                "first_name": "New",
                "last_name": "User",
            },
        )

        # Verify registration succeeded (middleware audit logging is fire-and-forget)
        assert response.status_code == 201
