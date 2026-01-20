"""Tests for children endpoints."""

from datetime import date, timedelta

import pytest
from httpx import AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.child import Child, Gender
from app.models.user import User
from app.shared.security import create_access_token, hash_password


async def create_test_user(
    db: AsyncSession,
    email: str = "parent@example.com",
) -> User:
    """Create a test user and return it."""
    user = User(
        email=email,
        password_hash=hash_password("testpassword123"),
        first_name="Test",
        last_name="Parent",
    )
    db.add(user)
    await db.commit()
    await db.refresh(user)
    return user


def get_auth_header(user: User) -> dict[str, str]:
    """Get authorization header for a user."""
    token = create_access_token(data={"sub": str(user.id)})
    return {"Authorization": f"Bearer {token}"}


class TestCreateChild:
    """Tests for POST /api/v1/children endpoint."""

    @pytest.mark.asyncio
    async def test_create_child_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful child registration."""
        user = await create_test_user(test_db)

        # Calculate a valid birth date (5 years old)
        birth_date = date.today() - timedelta(days=5 * 365)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "Juan",
                "birth_date": birth_date.isoformat(),
                "gender": "male",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 201
        data = response.json()
        assert data["name"] == "Juan"
        assert data["birth_date"] == birth_date.isoformat()
        assert data["gender"] == "male"
        assert data["consent_given"] is True
        assert data["consent_date"] is not None
        assert data["parent_id"] == str(user.id)
        assert data["is_active"] is True
        assert "id" in data

    @pytest.mark.asyncio
    async def test_create_child_creates_in_database(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that creating a child persists to the database."""
        user = await create_test_user(test_db)

        birth_date = date.today() - timedelta(days=10 * 365)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "Maria",
                "birth_date": birth_date.isoformat(),
                "gender": "female",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 201

        # Verify child exists in database
        result = await test_db.execute(
            select(Child).where(Child.name == "Maria")
        )
        child = result.scalar_one_or_none()

        assert child is not None
        assert child.name == "Maria"
        assert child.birth_date == birth_date
        assert child.gender == Gender.female
        assert child.parent_id == user.id
        assert child.created_by == user.id
        assert child.consent_given is True
        assert child.consent_date is not None

    @pytest.mark.asyncio
    async def test_create_child_gender_other(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test creating a child with gender 'other'."""
        user = await create_test_user(test_db)

        birth_date = date.today() - timedelta(days=8 * 365)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "Alex",
                "birth_date": birth_date.isoformat(),
                "gender": "other",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 201
        data = response.json()
        assert data["gender"] == "other"

    @pytest.mark.asyncio
    async def test_create_child_age_too_young_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that creating a child under 2 years old fails."""
        user = await create_test_user(test_db)

        # 1 year old
        birth_date = date.today() - timedelta(days=365)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "Baby",
                "birth_date": birth_date.isoformat(),
                "gender": "male",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 422
        data = response.json()
        assert "at least 2 years old" in data["detail"][0]["msg"]

    @pytest.mark.asyncio
    async def test_create_child_age_too_old_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that creating a child over 18 years old fails."""
        user = await create_test_user(test_db)

        # 19 years old (using accurate date calculation)
        today = date.today()
        birth_date = today.replace(year=today.year - 19)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "Adult",
                "birth_date": birth_date.isoformat(),
                "gender": "female",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 422
        data = response.json()
        assert "at most 18 years old" in data["detail"][0]["msg"]

    @pytest.mark.asyncio
    async def test_create_child_age_exactly_2_years(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that creating a child exactly 2 years old succeeds."""
        user = await create_test_user(test_db)

        # Calculate exactly 2 years ago (accounting for leap years)
        today = date.today()
        birth_date = today.replace(year=today.year - 2)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "TwoYearsOld",
                "birth_date": birth_date.isoformat(),
                "gender": "male",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 201

    @pytest.mark.asyncio
    async def test_create_child_age_exactly_18_years(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that creating a child exactly 18 years old succeeds."""
        user = await create_test_user(test_db)

        # Calculate exactly 18 years ago
        today = date.today()
        birth_date = today.replace(year=today.year - 18)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "EighteenYearsOld",
                "birth_date": birth_date.isoformat(),
                "gender": "female",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 201

    @pytest.mark.asyncio
    async def test_create_child_consent_required(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that consent_given must be true."""
        user = await create_test_user(test_db)

        birth_date = date.today() - timedelta(days=5 * 365)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "NoConsent",
                "birth_date": birth_date.isoformat(),
                "gender": "male",
                "consent_given": False,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 422
        data = response.json()
        assert "Consent must be given" in data["detail"][0]["msg"]

    @pytest.mark.asyncio
    async def test_create_child_unauthenticated_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that creating a child without authentication fails."""
        birth_date = date.today() - timedelta(days=5 * 365)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "NoAuth",
                "birth_date": birth_date.isoformat(),
                "gender": "male",
                "consent_given": True,
            },
        )

        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_create_child_invalid_token_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that creating a child with invalid token fails."""
        birth_date = date.today() - timedelta(days=5 * 365)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "InvalidToken",
                "birth_date": birth_date.isoformat(),
                "gender": "male",
                "consent_given": True,
            },
            headers={"Authorization": "Bearer invalid_token"},
        )

        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_create_child_missing_name_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that name is required."""
        user = await create_test_user(test_db)

        birth_date = date.today() - timedelta(days=5 * 365)

        response = await client.post(
            "/api/v1/children",
            json={
                "birth_date": birth_date.isoformat(),
                "gender": "male",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_create_child_invalid_gender_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that gender must be valid enum value."""
        user = await create_test_user(test_db)

        birth_date = date.today() - timedelta(days=5 * 365)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "InvalidGender",
                "birth_date": birth_date.isoformat(),
                "gender": "invalid",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_create_child_invalid_birth_date_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that birth_date must be valid date format."""
        user = await create_test_user(test_db)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "InvalidDate",
                "birth_date": "not-a-date",
                "gender": "male",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_create_child_name_too_long_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that name must not exceed 100 characters."""
        user = await create_test_user(test_db)

        birth_date = date.today() - timedelta(days=5 * 365)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "A" * 101,
                "birth_date": birth_date.isoformat(),
                "gender": "male",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 422
