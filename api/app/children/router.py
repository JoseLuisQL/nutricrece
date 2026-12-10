"""Children router for child (patient) management."""

from datetime import UTC, datetime
from typing import Annotated

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Query,
    Request,
    Response,
    UploadFile,
    status,
)
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models.child import Child
from ..models.user import User
from ..shared.audit import log_action
from ..shared.security import get_current_user
from .import_service import (
    ChildImportRowError,
    ImportFileFormatError,
    build_template_csv,
    build_template_xlsx,
    parse_import_file,
)
from .schemas import (
    ChildImportRowErrorResponse,
    ChildrenImportResponse,
    ChildrenListResponse,
    ChildResponse,
    CreateChildRequest,
    UpdateChildRequest,
)

router = APIRouter(prefix="/api/v1/children", tags=["children"])


@router.post(
    "",
    response_model=ChildResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_child(
    request: Request,
    child_data: CreateChildRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> Child:
    """Register a new child (patient) for the authenticated user.

    Args:
        request: The FastAPI request object.
        child_data: Child data with name, birth_date, gender, and consent_given.
        db: Database session.
        current_user: The authenticated parent user.

    Returns:
        The created child data.

    Raises:
        HTTPException: If user has not given consent.
    """
    # Validate user consent before creating a child
    if not current_user.consent_given:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User must give consent before registering children",
        )

    # Create new child associated with the current user
    child = Child(
        parent_id=current_user.id,
        created_by=current_user.id,
        name=child_data.name,
        birth_date=child_data.birth_date,
        gender=child_data.gender,
        consent_given=child_data.consent_given,
        consent_date=datetime.now(UTC) if child_data.consent_given else None,
    )

    db.add(child)

    # Log the create action for audit
    await log_action(
        db=db,
        request=request,
        action="create",
        user_id=current_user.id,
        entity_type="child",
        entity_id=child.id,
        new_values={
            "name": child_data.name,
            "birth_date": str(child_data.birth_date),
            "gender": child_data.gender.value,
        },
    )

    await db.commit()
    await db.refresh(child)

    return child


@router.get(
    "",
    response_model=ChildrenListResponse,
)
async def list_children(
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
    skip: int = Query(default=0, ge=0, description="Number of records to skip"),
    limit: int = Query(
        default=10, ge=1, le=100, description="Max number of records to return"
    ),
) -> ChildrenListResponse:
    """List all children (patients) for the authenticated user.

    Only returns active children (is_active=True, deleted_at=None).

    Args:
        db: Database session.
        current_user: The authenticated parent user.
        skip: Number of records to skip (for pagination).
        limit: Maximum number of records to return (1-100).

    Returns:
        List of children with pagination metadata.
    """
    # Base query: filter by parent_id, active, and not deleted
    base_query = select(Child).where(
        Child.parent_id == current_user.id,
        Child.is_active == True,  # noqa: E712
        Child.deleted_at.is_(None),
    )

    # Get total count
    count_query = select(func.count()).select_from(base_query.subquery())
    total_result = await db.execute(count_query)
    total = total_result.scalar() or 0

    # Get paginated results ordered by creation date (newest first)
    children_query = (
        base_query.order_by(Child.created_at.desc()).offset(skip).limit(limit)
    )
    result = await db.execute(children_query)
    children = result.scalars().all()

    return ChildrenListResponse(
        children=list(children),
        total=total,
        skip=skip,
        limit=limit,
    )


@router.get("/import-template")
async def download_import_template(
    _current_user: Annotated[User, Depends(get_current_user)],
    format: str = Query(
        default="xlsx",
        pattern="^(xlsx|csv)$",
        description="Template file format",
    ),
) -> Response:
    """Download the children bulk-import template as XLSX or CSV."""
    if format == "csv":
        content = build_template_csv()
        filename = "plantilla_ninos.csv"
        media_type = "text/csv; charset=utf-8"
    else:
        content = build_template_xlsx()
        filename = "plantilla_ninos.xlsx"
        media_type = (
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        )

    return Response(
        content=content,
        media_type=media_type,
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post(
    "/import",
    response_model=ChildrenImportResponse,
)
async def import_children(
    request: Request,
    file: Annotated[UploadFile, File(description="CSV or XLSX import file")],
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> ChildrenImportResponse:
    """Create or update children in bulk from a CSV or XLSX file.

    Rows with a valid ``id`` update that child. Rows without an ``id`` update an
    existing child with the same exact name when there is only one match;
    otherwise they create a new child.
    """
    if not current_user.consent_given:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User must give consent before importing children",
        )

    content = await file.read()
    try:
        rows, parse_errors = parse_import_file(file.filename or "", content)
    except ImportFileFormatError as exc:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=str(exc),
        ) from exc
    finally:
        await file.close()

    errors = list(parse_errors)
    initial_error_count = len(errors)
    created_count = 0
    updated_count = 0
    now = datetime.now(UTC)

    for row in rows:
        target: Child | None = None

        if row.child_id is not None:
            result = await db.execute(
                select(Child).where(
                    Child.id == row.child_id,
                    Child.parent_id == current_user.id,
                    Child.is_active == True,  # noqa: E712
                    Child.deleted_at.is_(None),
                )
            )
            target = result.scalar_one_or_none()
            if target is None:
                errors.append(
                    ChildImportRowError(
                        row_number=row.row_number,
                        message="no se encontró un niño activo con ese id",
                    )
                )
                continue
        else:
            normalized_name = row.name.casefold()
            result = await db.execute(
                select(Child).where(
                    Child.parent_id == current_user.id,
                    Child.is_active == True,  # noqa: E712
                    Child.deleted_at.is_(None),
                    func.lower(Child.name) == normalized_name,
                )
            )
            matches = result.scalars().all()
            if len(matches) > 1:
                errors.append(
                    ChildImportRowError(
                        row_number=row.row_number,
                        message=(
                            "hay varios niños con ese nombre; usa el id para "
                            "indicar cuál actualizar"
                        ),
                    )
                )
                continue
            if len(matches) == 1:
                target = matches[0]

        if target is not None:
            target.name = row.name
            target.birth_date = row.birth_date
            target.gender = row.gender
            updated_count += 1
            continue

        child = Child(
            parent_id=current_user.id,
            created_by=current_user.id,
            name=row.name,
            birth_date=row.birth_date,
            gender=row.gender,
            consent_given=True,
            consent_date=now,
        )
        db.add(child)
        created_count += 1

    if created_count or updated_count:
        await log_action(
            db=db,
            request=request,
            action="import",
            user_id=current_user.id,
            entity_type="child",
            new_values={
                "filename": file.filename,
                "created_count": created_count,
                "updated_count": updated_count,
                "error_count": len(errors),
            },
        )
        await db.commit()

    total_rows = len(rows) + initial_error_count
    return ChildrenImportResponse(
        total_rows=total_rows,
        created_count=created_count,
        updated_count=updated_count,
        error_count=len(errors),
        errors=[
            ChildImportRowErrorResponse(row=error.row_number, message=error.message)
            for error in errors
        ],
    )


@router.get(
    "/{child_id}",
    response_model=ChildResponse,
)
async def get_child(
    child_id: str,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> Child:
    """Get a specific child by ID.

    Args:
        child_id: The child's UUID.
        db: Database session.
        current_user: The authenticated parent user.

    Returns:
        The child data.

    Raises:
        HTTPException: If child not found or not owned by user.
    """
    import uuid as uuid_module

    try:
        child_uuid = uuid_module.UUID(child_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid child ID format",
        )

    result = await db.execute(
        select(Child).where(
            Child.id == child_uuid,
            Child.parent_id == current_user.id,
            Child.is_active == True,  # noqa: E712
            Child.deleted_at.is_(None),
        )
    )
    child = result.scalar_one_or_none()

    if not child:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Child not found",
        )

    return child


@router.put(
    "/{child_id}",
    response_model=ChildResponse,
)
async def update_child(
    request: Request,
    child_id: str,
    child_data: UpdateChildRequest,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> Child:
    """Update a child's information.

    Args:
        request: The FastAPI request object.
        child_id: The child's UUID.
        child_data: Updated child data.
        db: Database session.
        current_user: The authenticated parent user.

    Returns:
        The updated child data.

    Raises:
        HTTPException: If child not found or not owned by user.
    """
    import uuid as uuid_module

    try:
        child_uuid = uuid_module.UUID(child_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid child ID format",
        )

    result = await db.execute(
        select(Child).where(
            Child.id == child_uuid,
            Child.parent_id == current_user.id,
            Child.is_active == True,  # noqa: E712
            Child.deleted_at.is_(None),
        )
    )
    child = result.scalar_one_or_none()

    if not child:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Child not found",
        )

    # Store old values for audit
    old_values = {
        "name": child.name,
        "birth_date": str(child.birth_date),
        "gender": child.gender.value,
    }

    # Update fields if provided
    update_data = child_data.model_dump(exclude_unset=True)
    new_values = {}

    if "name" in update_data and update_data["name"] is not None:
        child.name = update_data["name"]
        new_values["name"] = update_data["name"]

    if "birth_date" in update_data and update_data["birth_date"] is not None:
        child.birth_date = update_data["birth_date"]
        new_values["birth_date"] = str(update_data["birth_date"])

    if "gender" in update_data and update_data["gender"] is not None:
        child.gender = update_data["gender"]
        new_values["gender"] = update_data["gender"].value

    if new_values:
        # Log the update action for audit
        await log_action(
            db=db,
            request=request,
            action="update",
            user_id=current_user.id,
            entity_type="child",
            entity_id=child.id,
            old_values=old_values,
            new_values=new_values,
        )

        await db.commit()
        await db.refresh(child)

    return child


@router.delete(
    "/{child_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_child(
    request: Request,
    child_id: str,
    db: Annotated[AsyncSession, Depends(get_db)],
    current_user: Annotated[User, Depends(get_current_user)],
) -> None:
    """Soft delete a child.

    Args:
        request: The FastAPI request object.
        child_id: The child's UUID.
        db: Database session.
        current_user: The authenticated parent user.

    Raises:
        HTTPException: If child not found or not owned by user.
    """
    import uuid as uuid_module

    try:
        child_uuid = uuid_module.UUID(child_id)
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid child ID format",
        )

    result = await db.execute(
        select(Child).where(
            Child.id == child_uuid,
            Child.parent_id == current_user.id,
            Child.is_active == True,  # noqa: E712
            Child.deleted_at.is_(None),
        )
    )
    child = result.scalar_one_or_none()

    if not child:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Child not found",
        )

    # Soft delete
    child.is_active = False
    child.deleted_at = datetime.now(UTC)

    # Log the delete action for audit
    await log_action(
        db=db,
        request=request,
        action="delete",
        user_id=current_user.id,
        entity_type="child",
        entity_id=child.id,
        old_values={
            "name": child.name,
            "birth_date": str(child.birth_date),
            "gender": child.gender.value,
        },
    )

    await db.commit()
