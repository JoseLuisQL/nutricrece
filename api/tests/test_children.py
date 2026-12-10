"""Tests for children endpoints."""

from datetime import UTC, date, datetime, timedelta
from io import BytesIO

import pytest
from httpx import AsyncClient
from openpyxl import Workbook
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.child import Child, Gender
from app.models.user import User
from app.shared.security import create_access_token, hash_password


async def create_test_user(
    db: AsyncSession,
    email: str = "parent@example.com",
    consent_given: bool = True,
) -> User:
    """Create a test user and return it."""
    user = User(
        email=email,
        password_hash=hash_password("testpassword123"),
        first_name="Test",
        last_name="Parent",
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

    @pytest.mark.asyncio
    async def test_create_child_user_consent_required(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that user must have given consent before registering children."""
        user = await create_test_user(test_db, consent_given=False)

        birth_date = date.today() - timedelta(days=5 * 365)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "NoUserConsent",
                "birth_date": birth_date.isoformat(),
                "gender": "male",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 403
        data = response.json()
        assert "User must give consent" in data["detail"]

    @pytest.mark.asyncio
    async def test_create_child_user_with_consent_succeeds(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that user with consent can register children."""
        user = await create_test_user(test_db, consent_given=True)

        birth_date = date.today() - timedelta(days=5 * 365)

        response = await client.post(
            "/api/v1/children",
            json={
                "name": "WithUserConsent",
                "birth_date": birth_date.isoformat(),
                "gender": "male",
                "consent_given": True,
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 201


async def create_test_child(
    db: AsyncSession,
    parent_id,
    name: str = "TestChild",
    is_active: bool = True,
    deleted_at: datetime | None = None,
) -> Child:
    """Create a test child and return it."""
    birth_date = date.today() - timedelta(days=5 * 365)
    child = Child(
        parent_id=parent_id,
        created_by=parent_id,
        name=name,
        birth_date=birth_date,
        gender=Gender.male,
        is_active=is_active,
        consent_given=True,
        consent_date=datetime.now(UTC),
        deleted_at=deleted_at,
    )
    db.add(child)
    await db.commit()
    await db.refresh(child)
    return child


class TestListChildren:
    """Tests for GET /api/v1/children endpoint."""

    @pytest.mark.asyncio
    async def test_list_children_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test listing children returns user's children."""
        user = await create_test_user(test_db)
        await create_test_child(test_db, user.id, name="Child1")
        await create_test_child(test_db, user.id, name="Child2")

        response = await client.get(
            "/api/v1/children",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 2
        assert data["skip"] == 0
        assert data["limit"] == 10
        assert len(data["children"]) == 2
        names = [c["name"] for c in data["children"]]
        assert "Child1" in names
        assert "Child2" in names

    @pytest.mark.asyncio
    async def test_list_children_empty(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test listing children when user has no children."""
        user = await create_test_user(test_db)

        response = await client.get(
            "/api/v1/children",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 0
        assert data["children"] == []

    @pytest.mark.asyncio
    async def test_list_children_filters_by_parent(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that users only see their own children."""
        user1 = await create_test_user(test_db, email="parent1@example.com")
        user2 = await create_test_user(test_db, email="parent2@example.com")
        await create_test_child(test_db, user1.id, name="User1Child")
        await create_test_child(test_db, user2.id, name="User2Child")

        response = await client.get(
            "/api/v1/children",
            headers=get_auth_header(user1),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert len(data["children"]) == 1
        assert data["children"][0]["name"] == "User1Child"

    @pytest.mark.asyncio
    async def test_list_children_excludes_inactive(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that inactive children are excluded."""
        user = await create_test_user(test_db)
        await create_test_child(test_db, user.id, name="ActiveChild", is_active=True)
        await create_test_child(test_db, user.id, name="InactiveChild", is_active=False)

        response = await client.get(
            "/api/v1/children",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert len(data["children"]) == 1
        assert data["children"][0]["name"] == "ActiveChild"

    @pytest.mark.asyncio
    async def test_list_children_excludes_deleted(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that soft-deleted children are excluded."""
        user = await create_test_user(test_db)
        await create_test_child(test_db, user.id, name="NotDeleted")
        await create_test_child(
            test_db, user.id, name="Deleted", deleted_at=datetime.now(UTC)
        )

        response = await client.get(
            "/api/v1/children",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert len(data["children"]) == 1
        assert data["children"][0]["name"] == "NotDeleted"

    @pytest.mark.asyncio
    async def test_list_children_pagination_skip(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test pagination with skip parameter."""
        user = await create_test_user(test_db)
        for i in range(5):
            await create_test_child(test_db, user.id, name=f"Child{i}")

        response = await client.get(
            "/api/v1/children?skip=2&limit=2",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 5
        assert data["skip"] == 2
        assert data["limit"] == 2
        assert len(data["children"]) == 2

    @pytest.mark.asyncio
    async def test_list_children_pagination_limit(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test pagination with limit parameter."""
        user = await create_test_user(test_db)
        for i in range(5):
            await create_test_child(test_db, user.id, name=f"Child{i}")

        response = await client.get(
            "/api/v1/children?limit=3",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 5
        assert data["limit"] == 3
        assert len(data["children"]) == 3

    @pytest.mark.asyncio
    async def test_list_children_unauthenticated_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that listing children without authentication fails."""
        response = await client.get("/api/v1/children")

        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_list_children_invalid_token_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that listing children with invalid token fails."""
        response = await client.get(
            "/api/v1/children",
            headers={"Authorization": "Bearer invalid_token"},
        )

        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_list_children_invalid_skip_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that negative skip value fails validation."""
        user = await create_test_user(test_db)

        response = await client.get(
            "/api/v1/children?skip=-1",
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_list_children_invalid_limit_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that limit > 100 fails validation."""
        user = await create_test_user(test_db)

        response = await client.get(
            "/api/v1/children?limit=101",
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_list_children_limit_zero_fails(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that limit=0 fails validation."""
        user = await create_test_user(test_db)

        response = await client.get(
            "/api/v1/children?limit=0",
            headers=get_auth_header(user),
        )

        assert response.status_code == 422


def build_import_xlsx(rows: list[list[object]]) -> bytes:
    """Build an in-memory XLSX import file."""
    workbook = Workbook()
    worksheet = workbook.active
    for row in rows:
        worksheet.append(row)
    output = BytesIO()
    workbook.save(output)
    return output.getvalue()


class TestChildrenPaginationBeyondDefault:
    """Regression tests proving more than ten children can be retrieved."""

    @pytest.mark.asyncio
    async def test_list_children_can_retrieve_more_than_ten_with_pagination(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that all children are accessible across paginated responses."""
        user = await create_test_user(test_db)
        for index in range(12):
            await create_test_child(test_db, user.id, name=f"PaginatedChild{index}")

        first_response = await client.get(
            "/api/v1/children",
            headers=get_auth_header(user),
        )
        second_response = await client.get(
            "/api/v1/children?skip=10&limit=10",
            headers=get_auth_header(user),
        )

        assert first_response.status_code == 200
        assert second_response.status_code == 200
        first = first_response.json()
        second = second_response.json()
        assert first["total"] == 12
        assert len(first["children"]) == 10
        assert len(second["children"]) == 2
        all_names = {
            child["name"] for child in first["children"] + second["children"]
        }
        assert len(all_names) == 12

    @pytest.mark.asyncio
    async def test_list_children_limit_100_returns_more_than_ten(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that clients can request a larger page instead of only ten rows."""
        user = await create_test_user(test_db)
        for index in range(12):
            await create_test_child(test_db, user.id, name=f"LargePageChild{index}")

        response = await client.get(
            "/api/v1/children?limit=100",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 12
        assert len(data["children"]) == 12


class TestChildrenImportTemplate:
    """Tests for GET /api/v1/children/import-template."""

    @pytest.mark.asyncio
    async def test_download_csv_template(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test downloading the CSV import template."""
        user = await create_test_user(test_db)

        response = await client.get(
            "/api/v1/children/import-template?format=csv",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        assert "text/csv" in response.headers["content-type"]
        assert "plantilla_ninos.csv" in response.headers["content-disposition"]
        assert "id,nombre,fecha_nacimiento,genero" in response.text

    @pytest.mark.asyncio
    async def test_download_xlsx_template(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test downloading the XLSX import template."""
        user = await create_test_user(test_db)

        response = await client.get(
            "/api/v1/children/import-template?format=xlsx",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        assert response.content.startswith(b"PK")
        assert "spreadsheetml.sheet" in response.headers["content-type"]
        assert "plantilla_ninos.xlsx" in response.headers["content-disposition"]


class TestChildrenImport:
    """Tests for POST /api/v1/children/import."""

    @pytest.mark.asyncio
    async def test_import_csv_creates_updates_and_reports_row_errors(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test CSV import creates, updates, and reports row errors."""
        user = await create_test_user(test_db)
        existing = await create_test_child(test_db, user.id, name="Existing Child")
        csv_content = (
            "id,nombre,fecha_nacimiento,genero\n"
            ",Existing Child,2018-01-01,female\n"
            ",Nuevo Importado,20/05/2019,male\n"
            ",Invalid Date,not-a-date,female\n"
        )

        response = await client.post(
            "/api/v1/children/import",
            files={"file": ("ninos.csv", csv_content.encode("utf-8"), "text/csv")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total_rows"] == 3
        assert data["created_count"] == 1
        assert data["updated_count"] == 1
        assert data["error_count"] == 1
        assert data["errors"][0]["row"] == 4

        await test_db.refresh(existing)
        assert existing.gender == Gender.female
        assert existing.birth_date == date(2018, 1, 1)
        result = await test_db.execute(
            select(Child).where(
                Child.parent_id == user.id,
                Child.name == "Nuevo Importado",
            )
        )
        created = result.scalar_one_or_none()
        assert created is not None
        assert created.gender == Gender.male
        assert created.consent_given is True

    @pytest.mark.asyncio
    async def test_import_xlsx_updates_by_uuid(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test XLSX import can update an existing child by UUID."""
        user = await create_test_user(test_db)
        existing = await create_test_child(test_db, user.id, name="Original Name")
        content = build_import_xlsx([
            ["id", "nombre", "fecha_nacimiento", "genero"],
            [str(existing.id), "Updated Name", "2017-06-15", "female"],
        ])

        response = await client.post(
            "/api/v1/children/import",
            files={
                "file": (
                    "ninos.xlsx",
                    content,
                    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
                )
            },
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["created_count"] == 0
        assert data["updated_count"] == 1
        assert data["error_count"] == 0

        await test_db.refresh(existing)
        assert existing.name == "Updated Name"
        assert existing.gender == Gender.female
        assert existing.birth_date == date(2017, 6, 15)

    @pytest.mark.asyncio
    async def test_import_rejects_unsupported_file_type(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test unsupported import extensions are rejected."""
        user = await create_test_user(test_db)

        response = await client.post(
            "/api/v1/children/import",
            files={"file": ("ninos.txt", b"nombre", "text/plain")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_import_requires_user_consent(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test importing children requires consent like individual creation."""
        user = await create_test_user(test_db, consent_given=False)
        csv_content = "id,nombre,fecha_nacimiento,genero\n,Test,2019-01-01,male\n"

        response = await client.post(
            "/api/v1/children/import",
            files={"file": ("ninos.csv", csv_content.encode("utf-8"), "text/csv")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 403
