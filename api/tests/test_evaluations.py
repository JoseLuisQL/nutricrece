"""Tests for evaluations endpoints."""

import io
import os
import shutil
import uuid
from datetime import UTC, date, datetime, timedelta

import pytest
from httpx import AsyncClient
from PIL import Image
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.child import Child, Gender
from app.models.evaluation import Evaluation
from app.models.user import User
from app.shared.security import create_access_token, hash_password

# Test storage directory
TEST_STORAGE_DIR = "./test_uploads"


@pytest.fixture(autouse=True)
def setup_test_storage(monkeypatch):
    """Set up and clean up test storage directory."""
    monkeypatch.setenv("IMAGE_STORAGE_DIR", TEST_STORAGE_DIR)
    os.makedirs(TEST_STORAGE_DIR, exist_ok=True)
    yield
    # Clean up after tests
    if os.path.exists(TEST_STORAGE_DIR):
        shutil.rmtree(TEST_STORAGE_DIR)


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


async def create_test_child(
    db: AsyncSession,
    parent_id,
    name: str = "TestChild",
    consent_given: bool = True,
) -> Child:
    """Create a test child and return it."""
    birth_date = date.today() - timedelta(days=5 * 365)
    child = Child(
        parent_id=parent_id,
        created_by=parent_id,
        name=name,
        birth_date=birth_date,
        gender=Gender.male,
        is_active=True,
        consent_given=consent_given,
        consent_date=datetime.now(UTC) if consent_given else None,
    )
    db.add(child)
    await db.commit()
    await db.refresh(child)
    return child


def get_auth_header(user: User) -> dict[str, str]:
    """Get authorization header for a user."""
    token = create_access_token(data={"sub": str(user.id)})
    return {"Authorization": f"Bearer {token}"}


def create_test_image_bytes(width: int = 100, height: int = 100) -> bytes:
    """Create a test image and return its bytes."""
    img = Image.new("RGB", (width, height), color="red")
    buffer = io.BytesIO()
    img.save(buffer, format="JPEG")
    buffer.seek(0)
    return buffer.getvalue()


class TestCreateEvaluation:
    """Tests for POST /api/v1/evaluations endpoint."""

    @pytest.mark.asyncio
    async def test_create_evaluation_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful evaluation creation."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        image_bytes = create_test_image_bytes()

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": str(child.id)},
            files={"image": ("test.jpg", image_bytes, "image/jpeg")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 201
        data = response.json()
        assert data["child_id"] == str(child.id)
        assert data["user_id"] == str(user.id)
        assert data["diagnosis"] in ["positive", "negative"]
        assert 0 <= data["probability"] <= 100
        assert data["risk_level"] in ["very_low", "low", "medium", "high"]
        assert data["is_simulation"] is True
        assert "image_path" in data
        assert data["image_path"].startswith("evaluations/")
        assert "id" in data
        assert "evaluated_at" in data
        assert "created_at" in data
        assert "updated_at" in data

    @pytest.mark.asyncio
    async def test_create_evaluation_persists_to_database(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that evaluation is persisted to database."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        image_bytes = create_test_image_bytes()

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": str(child.id)},
            files={"image": ("test.jpg", image_bytes, "image/jpeg")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 201
        data = response.json()

        # Verify in database
        result = await test_db.execute(
            select(Evaluation).where(Evaluation.id == uuid.UUID(data["id"]))
        )
        evaluation = result.scalar_one_or_none()

        assert evaluation is not None
        assert str(evaluation.child_id) == str(child.id)
        assert str(evaluation.user_id) == str(user.id)
        assert evaluation.is_simulation is True

    @pytest.mark.asyncio
    async def test_create_evaluation_saves_image_file(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that image file is saved to storage."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        image_bytes = create_test_image_bytes()

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": str(child.id)},
            files={"image": ("test.jpg", image_bytes, "image/jpeg")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 201
        data = response.json()

        # Verify file exists
        image_path = data["image_path"]
        filename = image_path.replace("evaluations/", "")
        full_path = os.path.join(TEST_STORAGE_DIR, filename)
        assert os.path.exists(full_path)

    @pytest.mark.asyncio
    async def test_create_evaluation_with_png_image(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation with PNG image."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        # Create PNG image
        img = Image.new("RGB", (100, 100), color="blue")
        buffer = io.BytesIO()
        img.save(buffer, format="PNG")
        buffer.seek(0)
        image_bytes = buffer.getvalue()

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": str(child.id)},
            files={"image": ("test.png", image_bytes, "image/png")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 201
        data = response.json()
        assert data["image_path"].endswith(".png")

    @pytest.mark.asyncio
    async def test_create_evaluation_child_not_found(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation with non-existent child."""
        user = await create_test_user(test_db)

        image_bytes = create_test_image_bytes()
        fake_child_id = "00000000-0000-0000-0000-000000000000"

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": fake_child_id},
            files={"image": ("test.jpg", image_bytes, "image/jpeg")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 404
        data = response.json()
        assert "Child not found" in data["detail"]

    @pytest.mark.asyncio
    async def test_create_evaluation_child_belongs_to_other_user(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation for child belonging to another user."""
        user1 = await create_test_user(test_db, email="user1@example.com")
        user2 = await create_test_user(test_db, email="user2@example.com")
        child = await create_test_child(test_db, user1.id)

        image_bytes = create_test_image_bytes()

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": str(child.id)},
            files={"image": ("test.jpg", image_bytes, "image/jpeg")},
            headers=get_auth_header(user2),
        )

        assert response.status_code == 403
        data = response.json()
        assert "permission" in data["detail"].lower()

    @pytest.mark.asyncio
    async def test_create_evaluation_child_without_consent(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation for child without consent."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id, consent_given=False)

        image_bytes = create_test_image_bytes()

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": str(child.id)},
            files={"image": ("test.jpg", image_bytes, "image/jpeg")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 403
        data = response.json()
        assert "Consent" in data["detail"]

    @pytest.mark.asyncio
    async def test_create_evaluation_user_without_consent(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation when user has no consent."""
        user = await create_test_user(test_db, consent_given=False)
        # Child is created with different parent to avoid consent check on child
        # But user consent is checked first

        image_bytes = create_test_image_bytes()
        fake_child_id = "00000000-0000-0000-0000-000000000000"

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": fake_child_id},
            files={"image": ("test.jpg", image_bytes, "image/jpeg")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 403
        data = response.json()
        assert "User must give consent" in data["detail"]

    @pytest.mark.asyncio
    async def test_create_evaluation_invalid_image_type(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation with invalid file type."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": str(child.id)},
            files={"image": ("test.txt", b"not an image", "text/plain")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 400
        data = response.json()
        assert "Invalid file type" in data["detail"]

    @pytest.mark.asyncio
    async def test_create_evaluation_empty_image(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation with empty image file."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": str(child.id)},
            files={"image": ("test.jpg", b"", "image/jpeg")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 400
        data = response.json()
        assert "empty" in data["detail"].lower()

    @pytest.mark.asyncio
    async def test_create_evaluation_unauthenticated(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation without authentication."""
        image_bytes = create_test_image_bytes()

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": "00000000-0000-0000-0000-000000000000"},
            files={"image": ("test.jpg", image_bytes, "image/jpeg")},
        )

        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_create_evaluation_invalid_token(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation with invalid token."""
        image_bytes = create_test_image_bytes()

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": "00000000-0000-0000-0000-000000000000"},
            files={"image": ("test.jpg", image_bytes, "image/jpeg")},
            headers={"Authorization": "Bearer invalid_token"},
        )

        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_create_evaluation_missing_child_id(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation without child_id."""
        user = await create_test_user(test_db)
        image_bytes = create_test_image_bytes()

        response = await client.post(
            "/api/v1/evaluations",
            files={"image": ("test.jpg", image_bytes, "image/jpeg")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_create_evaluation_missing_image(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation without image file."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": str(child.id)},
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_create_evaluation_invalid_child_id_format(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation with invalid child_id format."""
        user = await create_test_user(test_db)
        image_bytes = create_test_image_bytes()

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": "not-a-uuid"},
            files={"image": ("test.jpg", image_bytes, "image/jpeg")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_create_evaluation_deleted_child(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test evaluation creation for a soft-deleted child."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        # Soft delete the child
        child.deleted_at = datetime.now(UTC)
        await test_db.commit()
        await test_db.refresh(child)

        image_bytes = create_test_image_bytes()

        response = await client.post(
            "/api/v1/evaluations",
            data={"child_id": str(child.id)},
            files={"image": ("test.jpg", image_bytes, "image/jpeg")},
            headers=get_auth_header(user),
        )

        assert response.status_code == 404
        data = response.json()
        assert "Child not found" in data["detail"]

    @pytest.mark.asyncio
    async def test_create_evaluation_probability_in_valid_range(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that probability is always between 0 and 100."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        image_bytes = create_test_image_bytes()

        # Run multiple evaluations to verify probability range
        for _ in range(5):
            response = await client.post(
                "/api/v1/evaluations",
                data={"child_id": str(child.id)},
                files={"image": ("test.jpg", image_bytes, "image/jpeg")},
                headers=get_auth_header(user),
            )

            assert response.status_code == 201
            data = response.json()
            assert 0 <= data["probability"] <= 100

    @pytest.mark.asyncio
    async def test_create_evaluation_risk_level_matches_probability(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that risk_level correctly corresponds to probability."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        image_bytes = create_test_image_bytes()

        # Run multiple evaluations and verify risk level mapping
        for _ in range(10):
            response = await client.post(
                "/api/v1/evaluations",
                data={"child_id": str(child.id)},
                files={"image": ("test.jpg", image_bytes, "image/jpeg")},
                headers=get_auth_header(user),
            )

            assert response.status_code == 201
            data = response.json()
            probability = data["probability"]
            risk_level = data["risk_level"]

            if probability <= 25:
                assert risk_level == "very_low"
            elif probability <= 50:
                assert risk_level == "low"
            elif probability <= 75:
                assert risk_level == "medium"
            else:
                assert risk_level == "high"


async def create_test_evaluation(
    db: AsyncSession,
    child_id,
    user_id,
    evaluated_at: datetime | None = None,
) -> Evaluation:
    """Create a test evaluation and return it."""
    from app.models.evaluation import Diagnosis, RiskLevel

    if evaluated_at is None:
        evaluated_at = datetime.now(UTC)

    evaluation = Evaluation(
        child_id=child_id,
        user_id=user_id,
        image_path="evaluations/test.jpg",
        diagnosis=Diagnosis.negative,
        probability=25.0,
        risk_level=RiskLevel.very_low,
        is_simulation=True,
        evaluated_at=evaluated_at,
    )
    db.add(evaluation)
    await db.commit()
    await db.refresh(evaluation)
    return evaluation


class TestListEvaluations:
    """Tests for GET /api/v1/evaluations endpoint."""

    @pytest.mark.asyncio
    async def test_list_evaluations_success(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test successful listing of evaluations."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        # Create some evaluations
        await create_test_evaluation(test_db, child.id, user.id)
        await create_test_evaluation(test_db, child.id, user.id)

        response = await client.get(
            "/api/v1/evaluations",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert "evaluations" in data
        assert "total" in data
        assert "skip" in data
        assert "limit" in data
        assert data["total"] == 2
        assert len(data["evaluations"]) == 2

    @pytest.mark.asyncio
    async def test_list_evaluations_empty(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test listing evaluations when none exist."""
        user = await create_test_user(test_db)

        response = await client.get(
            "/api/v1/evaluations",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["evaluations"] == []
        assert data["total"] == 0

    @pytest.mark.asyncio
    async def test_list_evaluations_ordered_by_date_descending(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that evaluations are ordered by evaluated_at descending."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        # Create evaluations with specific dates
        old_eval = await create_test_evaluation(
            test_db, child.id, user.id,
            evaluated_at=datetime.now(UTC) - timedelta(days=2)
        )
        new_eval = await create_test_evaluation(
            test_db, child.id, user.id,
            evaluated_at=datetime.now(UTC) - timedelta(days=1)
        )

        response = await client.get(
            "/api/v1/evaluations",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert len(data["evaluations"]) == 2
        # Newest should be first
        assert data["evaluations"][0]["id"] == str(new_eval.id)
        assert data["evaluations"][1]["id"] == str(old_eval.id)

    @pytest.mark.asyncio
    async def test_list_evaluations_filter_by_child_id(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test filtering evaluations by child_id."""
        user = await create_test_user(test_db)
        child1 = await create_test_child(test_db, user.id, name="Child1")
        child2 = await create_test_child(test_db, user.id, name="Child2")

        # Create evaluations for both children
        await create_test_evaluation(test_db, child1.id, user.id)
        await create_test_evaluation(test_db, child1.id, user.id)
        await create_test_evaluation(test_db, child2.id, user.id)

        response = await client.get(
            f"/api/v1/evaluations?child_id={child1.id}",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 2
        assert len(data["evaluations"]) == 2
        for eval_data in data["evaluations"]:
            assert eval_data["child_id"] == str(child1.id)

    @pytest.mark.asyncio
    async def test_list_evaluations_filter_child_not_found(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test filtering by non-existent child_id."""
        user = await create_test_user(test_db)
        fake_child_id = "00000000-0000-0000-0000-000000000000"

        response = await client.get(
            f"/api/v1/evaluations?child_id={fake_child_id}",
            headers=get_auth_header(user),
        )

        assert response.status_code == 404
        data = response.json()
        assert "Child not found" in data["detail"]

    @pytest.mark.asyncio
    async def test_list_evaluations_filter_child_belongs_to_other_user(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test filtering by child_id belonging to another user."""
        user1 = await create_test_user(test_db, email="user1@example.com")
        user2 = await create_test_user(test_db, email="user2@example.com")
        child = await create_test_child(test_db, user1.id)

        response = await client.get(
            f"/api/v1/evaluations?child_id={child.id}",
            headers=get_auth_header(user2),
        )

        assert response.status_code == 403
        data = response.json()
        assert "permission" in data["detail"].lower()

    @pytest.mark.asyncio
    async def test_list_evaluations_only_returns_own_children(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that only evaluations for user's own children are returned."""
        user1 = await create_test_user(test_db, email="user1@example.com")
        user2 = await create_test_user(test_db, email="user2@example.com")
        child1 = await create_test_child(test_db, user1.id, name="Child1")
        child2 = await create_test_child(test_db, user2.id, name="Child2")

        # Create evaluations for both children
        await create_test_evaluation(test_db, child1.id, user1.id)
        await create_test_evaluation(test_db, child2.id, user2.id)

        response = await client.get(
            "/api/v1/evaluations",
            headers=get_auth_header(user1),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert len(data["evaluations"]) == 1
        assert data["evaluations"][0]["child_id"] == str(child1.id)

    @pytest.mark.asyncio
    async def test_list_evaluations_pagination(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test pagination with skip and limit."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        # Create 5 evaluations
        for i in range(5):
            await create_test_evaluation(
                test_db, child.id, user.id,
                evaluated_at=datetime.now(UTC) - timedelta(days=i)
            )

        # Get first page
        response = await client.get(
            "/api/v1/evaluations?skip=0&limit=2",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 5
        assert len(data["evaluations"]) == 2
        assert data["skip"] == 0
        assert data["limit"] == 2

        # Get second page
        response = await client.get(
            "/api/v1/evaluations?skip=2&limit=2",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 5
        assert len(data["evaluations"]) == 2
        assert data["skip"] == 2
        assert data["limit"] == 2

    @pytest.mark.asyncio
    async def test_list_evaluations_unauthenticated(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test listing evaluations without authentication."""
        response = await client.get("/api/v1/evaluations")
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_list_evaluations_invalid_token(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test listing evaluations with invalid token."""
        response = await client.get(
            "/api/v1/evaluations",
            headers={"Authorization": "Bearer invalid_token"},
        )
        assert response.status_code == 401

    @pytest.mark.asyncio
    async def test_list_evaluations_excludes_deleted(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that soft-deleted evaluations are excluded."""
        user = await create_test_user(test_db)
        child = await create_test_child(test_db, user.id)

        # Create evaluations
        eval1 = await create_test_evaluation(test_db, child.id, user.id)
        eval2 = await create_test_evaluation(test_db, child.id, user.id)

        # Soft delete one
        eval1.deleted_at = datetime.now(UTC)
        await test_db.commit()

        response = await client.get(
            "/api/v1/evaluations",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert len(data["evaluations"]) == 1
        assert data["evaluations"][0]["id"] == str(eval2.id)

    @pytest.mark.asyncio
    async def test_list_evaluations_excludes_deleted_children(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that evaluations for deleted children are excluded."""
        user = await create_test_user(test_db)
        child1 = await create_test_child(test_db, user.id, name="Child1")
        child2 = await create_test_child(test_db, user.id, name="Child2")

        # Create evaluations
        await create_test_evaluation(test_db, child1.id, user.id)
        eval2 = await create_test_evaluation(test_db, child2.id, user.id)

        # Soft delete child1
        child1.deleted_at = datetime.now(UTC)
        await test_db.commit()

        response = await client.get(
            "/api/v1/evaluations",
            headers=get_auth_header(user),
        )

        assert response.status_code == 200
        data = response.json()
        assert data["total"] == 1
        assert len(data["evaluations"]) == 1
        assert data["evaluations"][0]["id"] == str(eval2.id)

    @pytest.mark.asyncio
    async def test_list_evaluations_limit_validation(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that limit is validated (max 100)."""
        user = await create_test_user(test_db)

        response = await client.get(
            "/api/v1/evaluations?limit=200",
            headers=get_auth_header(user),
        )

        assert response.status_code == 422

    @pytest.mark.asyncio
    async def test_list_evaluations_skip_validation(
        self, client: AsyncClient, test_db: AsyncSession
    ):
        """Test that skip cannot be negative."""
        user = await create_test_user(test_db)

        response = await client.get(
            "/api/v1/evaluations?skip=-1",
            headers=get_auth_header(user),
        )

        assert response.status_code == 422
