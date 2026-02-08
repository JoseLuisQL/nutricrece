"""Reports router for admin analytics and metrics."""

from datetime import UTC, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Depends, Query
from fastapi.responses import StreamingResponse
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from ..database import get_db
from ..models.child import Child, Gender
from ..models.evaluation import Diagnosis, Evaluation, RiskLevel
from ..models.user import User, UserRole
from ..shared.security import require_admin
from .export import generate_excel_report, generate_pdf_report
from .schemas import (
    AgeGroupCount,
    ChildrenReport,
    DiagnosisCount,
    EvaluationsReport,
    GenderCount,
    MonthlyCount,
    OverviewReport,
    PeriodCount,
    RiskLevelCount,
    RoleCount,
    TrendsReport,
    UsersReport,
)

router = APIRouter(prefix="/api/v1/reports", tags=["reports"])


@router.get("/overview", response_model=OverviewReport)
async def get_overview_report(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> OverviewReport:
    """Get general system statistics.

    Returns overview metrics including total users, children, evaluations,
    and activity in the last 30 days.
    """
    now = datetime.now(UTC)
    thirty_days_ago = now - timedelta(days=30)

    # Total users (not deleted)
    users_result = await db.execute(
        select(func.count()).select_from(User).where(User.deleted_at.is_(None))
    )
    total_users = users_result.scalar() or 0

    # Total children (not deleted)
    children_result = await db.execute(
        select(func.count()).select_from(Child).where(Child.deleted_at.is_(None))
    )
    total_children = children_result.scalar() or 0

    # Total evaluations (not deleted)
    evals_result = await db.execute(
        select(func.count())
        .select_from(Evaluation)
        .where(Evaluation.deleted_at.is_(None))
    )
    total_evaluations = evals_result.scalar() or 0

    # Positive evaluations
    positive_result = await db.execute(
        select(func.count())
        .select_from(Evaluation)
        .where(
            Evaluation.deleted_at.is_(None),
            Evaluation.diagnosis == Diagnosis.positive,
        )
    )
    positive_evaluations = positive_result.scalar() or 0

    # Negative evaluations
    negative_evaluations = total_evaluations - positive_evaluations

    # Simulation evaluations
    simulation_result = await db.execute(
        select(func.count())
        .select_from(Evaluation)
        .where(
            Evaluation.deleted_at.is_(None),
            Evaluation.is_simulation == True,  # noqa: E712
        )
    )
    simulation_evaluations = simulation_result.scalar() or 0

    # Active users in last 30 days (users with last_login in period)
    active_result = await db.execute(
        select(func.count())
        .select_from(User)
        .where(
            User.deleted_at.is_(None),
            User.last_login >= thirty_days_ago,
        )
    )
    active_users_last_30_days = active_result.scalar() or 0

    return OverviewReport(
        total_users=total_users,
        total_children=total_children,
        total_evaluations=total_evaluations,
        positive_evaluations=positive_evaluations,
        negative_evaluations=negative_evaluations,
        simulation_evaluations=simulation_evaluations,
        active_users_last_30_days=active_users_last_30_days,
    )


@router.get("/evaluations", response_model=EvaluationsReport)
async def get_evaluations_report(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> EvaluationsReport:
    """Get detailed evaluations metrics.

    Returns breakdown by diagnosis, risk level, monthly trends,
    and average probability.
    """
    base_filter = Evaluation.deleted_at.is_(None)

    # Count by diagnosis
    positive_result = await db.execute(
        select(func.count())
        .select_from(Evaluation)
        .where(base_filter, Evaluation.diagnosis == Diagnosis.positive)
    )
    positive_count = positive_result.scalar() or 0

    negative_result = await db.execute(
        select(func.count())
        .select_from(Evaluation)
        .where(base_filter, Evaluation.diagnosis == Diagnosis.negative)
    )
    negative_count = negative_result.scalar() or 0

    # Count by risk level
    risk_counts = {}
    for risk in RiskLevel:
        result = await db.execute(
            select(func.count())
            .select_from(Evaluation)
            .where(base_filter, Evaluation.risk_level == risk)
        )
        risk_counts[risk.value] = result.scalar() or 0

    # Average probability
    avg_result = await db.execute(
        select(func.avg(Evaluation.probability))
        .select_from(Evaluation)
        .where(base_filter)
    )
    average_probability = avg_result.scalar() or 0.0

    # Monthly counts (last 12 months)
    now = datetime.now(UTC)
    monthly_counts = []

    for i in range(11, -1, -1):
        month_date = now - timedelta(days=i * 30)
        month_start = month_date.replace(
            day=1, hour=0, minute=0, second=0, microsecond=0
        )
        if month_date.month == 12:
            next_month = month_start.replace(year=month_start.year + 1, month=1)
        else:
            next_month = month_start.replace(month=month_start.month + 1)

        result = await db.execute(
            select(func.count())
            .select_from(Evaluation)
            .where(
                base_filter,
                Evaluation.evaluated_at >= month_start,
                Evaluation.evaluated_at < next_month,
            )
        )
        count = result.scalar() or 0
        month_name = month_start.strftime("%Y-%m")
        monthly_counts.append(MonthlyCount(month=month_name, count=count))

    total = positive_count + negative_count

    return EvaluationsReport(
        by_diagnosis=DiagnosisCount(positive=positive_count, negative=negative_count),
        by_risk_level=RiskLevelCount(
            very_low=risk_counts.get("very_low", 0),
            low=risk_counts.get("low", 0),
            medium=risk_counts.get("medium", 0),
            high=risk_counts.get("high", 0),
        ),
        by_month=monthly_counts,
        average_probability=round(average_probability, 2),
        total=total,
    )


@router.get("/users", response_model=UsersReport)
async def get_users_report(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> UsersReport:
    """Get user statistics by role and status."""
    base_filter = User.deleted_at.is_(None)
    now = datetime.now(UTC)
    thirty_days_ago = now - timedelta(days=30)

    # Count by role
    role_counts = {}
    for role in UserRole:
        result = await db.execute(
            select(func.count())
            .select_from(User)
            .where(base_filter, User.role == role)
        )
        role_counts[role.value] = result.scalar() or 0

    # Active users
    active_result = await db.execute(
        select(func.count())
        .select_from(User)
        .where(base_filter, User.is_active == True)  # noqa: E712
    )
    active_count = active_result.scalar() or 0

    # Inactive users
    inactive_result = await db.execute(
        select(func.count())
        .select_from(User)
        .where(base_filter, User.is_active == False)  # noqa: E712
    )
    inactive_count = inactive_result.scalar() or 0

    # New users in last 30 days
    new_result = await db.execute(
        select(func.count())
        .select_from(User)
        .where(base_filter, User.created_at >= thirty_days_ago)
    )
    new_users = new_result.scalar() or 0

    total = active_count + inactive_count

    return UsersReport(
        by_role=RoleCount(
            parent=role_counts.get("parent", 0),
            health_tech=role_counts.get("health_tech", 0),
            nutritionist=role_counts.get("nutritionist", 0),
            researcher=role_counts.get("researcher", 0),
            admin=role_counts.get("admin", 0),
        ),
        active_count=active_count,
        inactive_count=inactive_count,
        new_users_last_30_days=new_users,
        total=total,
    )


@router.get("/children", response_model=ChildrenReport)
async def get_children_report(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
) -> ChildrenReport:
    """Get children registration metrics."""
    base_filter = Child.deleted_at.is_(None)
    today = datetime.now(UTC).date()

    # Total children
    total_result = await db.execute(
        select(func.count()).select_from(Child).where(base_filter)
    )
    total = total_result.scalar() or 0

    # Count by gender
    gender_counts = {}
    for gender in Gender:
        result = await db.execute(
            select(func.count())
            .select_from(Child)
            .where(base_filter, Child.gender == gender)
        )
        gender_counts[gender.value] = result.scalar() or 0

    # With consent
    consent_result = await db.execute(
        select(func.count())
        .select_from(Child)
        .where(base_filter, Child.consent_given == True)  # noqa: E712
    )
    with_consent = consent_result.scalar() or 0

    # Age groups: 2-5, 6-10, 11-14, 15-18
    age_groups = [
        ("2-5 años", 2, 5),
        ("6-10 años", 6, 10),
        ("11-14 años", 11, 14),
        ("15-18 años", 15, 18),
    ]

    age_group_counts = []
    for label, min_age, max_age in age_groups:
        min_date = today.replace(year=today.year - max_age - 1)
        max_date = today.replace(year=today.year - min_age)

        result = await db.execute(
            select(func.count())
            .select_from(Child)
            .where(
                base_filter,
                Child.birth_date <= max_date,
                Child.birth_date > min_date,
            )
        )
        count = result.scalar() or 0
        age_group_counts.append(AgeGroupCount(range=label, count=count))

    return ChildrenReport(
        total=total,
        by_gender=GenderCount(
            male=gender_counts.get("male", 0),
            female=gender_counts.get("female", 0),
            other=gender_counts.get("other", 0),
        ),
        by_age_group=age_group_counts,
        with_consent=with_consent,
    )


@router.get("/trends", response_model=TrendsReport)
async def get_trends_report(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
    period: str = Query(
        default="month",
        description="Period type: 'day', 'week', or 'month'",
    ),
) -> TrendsReport:
    """Get temporal trends for evaluations and registrations."""
    now = datetime.now(UTC)
    evaluations_data = []
    registrations_data = []

    if period == "day":
        # Last 30 days
        for i in range(29, -1, -1):
            day = now - timedelta(days=i)
            day_start = day.replace(hour=0, minute=0, second=0, microsecond=0)
            day_end = day_start + timedelta(days=1)

            # Evaluations
            eval_result = await db.execute(
                select(func.count())
                .select_from(Evaluation)
                .where(
                    Evaluation.deleted_at.is_(None),
                    Evaluation.evaluated_at >= day_start,
                    Evaluation.evaluated_at < day_end,
                )
            )
            eval_count = eval_result.scalar() or 0

            # User registrations
            reg_result = await db.execute(
                select(func.count())
                .select_from(User)
                .where(
                    User.deleted_at.is_(None),
                    User.created_at >= day_start,
                    User.created_at < day_end,
                )
            )
            reg_count = reg_result.scalar() or 0

            date_str = day_start.strftime("%Y-%m-%d")
            evaluations_data.append(PeriodCount(date=date_str, count=eval_count))
            registrations_data.append(PeriodCount(date=date_str, count=reg_count))

    elif period == "week":
        # Last 12 weeks
        for i in range(11, -1, -1):
            week_start = now - timedelta(weeks=i, days=now.weekday())
            week_start = week_start.replace(hour=0, minute=0, second=0, microsecond=0)
            week_end = week_start + timedelta(weeks=1)

            # Evaluations
            eval_result = await db.execute(
                select(func.count())
                .select_from(Evaluation)
                .where(
                    Evaluation.deleted_at.is_(None),
                    Evaluation.evaluated_at >= week_start,
                    Evaluation.evaluated_at < week_end,
                )
            )
            eval_count = eval_result.scalar() or 0

            # User registrations
            reg_result = await db.execute(
                select(func.count())
                .select_from(User)
                .where(
                    User.deleted_at.is_(None),
                    User.created_at >= week_start,
                    User.created_at < week_end,
                )
            )
            reg_count = reg_result.scalar() or 0

            date_str = f"Sem {week_start.strftime('%d/%m')}"
            evaluations_data.append(PeriodCount(date=date_str, count=eval_count))
            registrations_data.append(PeriodCount(date=date_str, count=reg_count))

    else:
        # Last 12 months (default)
        for i in range(11, -1, -1):
            month_date = now - timedelta(days=i * 30)
            month_start = month_date.replace(
                day=1, hour=0, minute=0, second=0, microsecond=0
            )
            if month_start.month == 12:
                next_month = month_start.replace(year=month_start.year + 1, month=1)
            else:
                next_month = month_start.replace(month=month_start.month + 1)

            # Evaluations
            eval_result = await db.execute(
                select(func.count())
                .select_from(Evaluation)
                .where(
                    Evaluation.deleted_at.is_(None),
                    Evaluation.evaluated_at >= month_start,
                    Evaluation.evaluated_at < next_month,
                )
            )
            eval_count = eval_result.scalar() or 0

            # User registrations
            reg_result = await db.execute(
                select(func.count())
                .select_from(User)
                .where(
                    User.deleted_at.is_(None),
                    User.created_at >= month_start,
                    User.created_at < next_month,
                )
            )
            reg_count = reg_result.scalar() or 0

            date_str = month_start.strftime("%b %Y")
            evaluations_data.append(PeriodCount(date=date_str, count=eval_count))
            registrations_data.append(PeriodCount(date=date_str, count=reg_count))

    return TrendsReport(
        evaluations_by_period=evaluations_data,
        registrations_by_period=registrations_data,
        period_type=period,
    )


# Helper function to get all report data
async def _get_all_reports(
    db: AsyncSession,
    date_from: datetime | None = None,
    date_to: datetime | None = None,
) -> tuple[OverviewReport, EvaluationsReport, UsersReport, ChildrenReport]:
    """Get all report data for export."""
    now = datetime.now(UTC)
    thirty_days_ago = now - timedelta(days=30)

    # Build date filter for evaluations
    eval_date_filters = [Evaluation.deleted_at.is_(None)]
    if date_from:
        eval_date_filters.append(Evaluation.evaluated_at >= date_from)
    if date_to:
        eval_date_filters.append(Evaluation.evaluated_at <= date_to)

    # Overview
    users_result = await db.execute(
        select(func.count()).select_from(User).where(User.deleted_at.is_(None))
    )
    total_users = users_result.scalar() or 0

    children_result = await db.execute(
        select(func.count()).select_from(Child).where(Child.deleted_at.is_(None))
    )
    total_children = children_result.scalar() or 0

    evals_result = await db.execute(
        select(func.count()).select_from(Evaluation).where(*eval_date_filters)
    )
    total_evaluations = evals_result.scalar() or 0

    positive_result = await db.execute(
        select(func.count())
        .select_from(Evaluation)
        .where(*eval_date_filters, Evaluation.diagnosis == Diagnosis.positive)
    )
    positive_evaluations = positive_result.scalar() or 0
    negative_evaluations = total_evaluations - positive_evaluations

    simulation_result = await db.execute(
        select(func.count())
        .select_from(Evaluation)
        .where(*eval_date_filters, Evaluation.is_simulation == True)  # noqa: E712
    )
    simulation_evaluations = simulation_result.scalar() or 0

    active_result = await db.execute(
        select(func.count())
        .select_from(User)
        .where(User.deleted_at.is_(None), User.last_login >= thirty_days_ago)
    )
    active_users_last_30_days = active_result.scalar() or 0

    overview = OverviewReport(
        total_users=total_users,
        total_children=total_children,
        total_evaluations=total_evaluations,
        positive_evaluations=positive_evaluations,
        negative_evaluations=negative_evaluations,
        simulation_evaluations=simulation_evaluations,
        active_users_last_30_days=active_users_last_30_days,
    )

    # Evaluations report
    risk_counts = {}
    for risk in RiskLevel:
        result = await db.execute(
            select(func.count())
            .select_from(Evaluation)
            .where(*eval_date_filters, Evaluation.risk_level == risk)
        )
        risk_counts[risk.value] = result.scalar() or 0

    avg_result = await db.execute(
        select(func.avg(Evaluation.probability))
        .select_from(Evaluation)
        .where(*eval_date_filters)
    )
    average_probability = avg_result.scalar() or 0.0

    evaluations = EvaluationsReport(
        by_diagnosis=DiagnosisCount(
            positive=positive_evaluations, negative=negative_evaluations
        ),
        by_risk_level=RiskLevelCount(
            very_low=risk_counts.get("very_low", 0),
            low=risk_counts.get("low", 0),
            medium=risk_counts.get("medium", 0),
            high=risk_counts.get("high", 0),
        ),
        by_month=[],
        average_probability=round(average_probability, 2),
        total=total_evaluations,
    )

    # Users report
    role_counts = {}
    for role in UserRole:
        result = await db.execute(
            select(func.count())
            .select_from(User)
            .where(User.deleted_at.is_(None), User.role == role)
        )
        role_counts[role.value] = result.scalar() or 0

    active_count_result = await db.execute(
        select(func.count())
        .select_from(User)
        .where(User.deleted_at.is_(None), User.is_active == True)  # noqa: E712
    )
    active_count = active_count_result.scalar() or 0

    inactive_count_result = await db.execute(
        select(func.count())
        .select_from(User)
        .where(User.deleted_at.is_(None), User.is_active == False)  # noqa: E712
    )
    inactive_count = inactive_count_result.scalar() or 0

    new_result = await db.execute(
        select(func.count())
        .select_from(User)
        .where(User.deleted_at.is_(None), User.created_at >= thirty_days_ago)
    )
    new_users = new_result.scalar() or 0

    users = UsersReport(
        by_role=RoleCount(
            parent=role_counts.get("parent", 0),
            health_tech=role_counts.get("health_tech", 0),
            nutritionist=role_counts.get("nutritionist", 0),
            researcher=role_counts.get("researcher", 0),
            admin=role_counts.get("admin", 0),
        ),
        active_count=active_count,
        inactive_count=inactive_count,
        new_users_last_30_days=new_users,
        total=active_count + inactive_count,
    )

    # Children report
    today = datetime.now(UTC).date()
    total_children_result = await db.execute(
        select(func.count()).select_from(Child).where(Child.deleted_at.is_(None))
    )
    total_ch = total_children_result.scalar() or 0

    gender_counts = {}
    for gender in Gender:
        result = await db.execute(
            select(func.count())
            .select_from(Child)
            .where(Child.deleted_at.is_(None), Child.gender == gender)
        )
        gender_counts[gender.value] = result.scalar() or 0

    consent_result = await db.execute(
        select(func.count())
        .select_from(Child)
        .where(Child.deleted_at.is_(None), Child.consent_given == True)  # noqa: E712
    )
    with_consent = consent_result.scalar() or 0

    age_groups = [
        ("2-5 años", 2, 5),
        ("6-10 años", 6, 10),
        ("11-14 años", 11, 14),
        ("15-18 años", 15, 18),
    ]
    age_group_counts = []
    for label, min_age, max_age in age_groups:
        min_date = today.replace(year=today.year - max_age - 1)
        max_date = today.replace(year=today.year - min_age)
        result = await db.execute(
            select(func.count())
            .select_from(Child)
            .where(
                Child.deleted_at.is_(None),
                Child.birth_date <= max_date,
                Child.birth_date > min_date,
            )
        )
        count = result.scalar() or 0
        age_group_counts.append(AgeGroupCount(range=label, count=count))

    children = ChildrenReport(
        total=total_ch,
        by_gender=GenderCount(
            male=gender_counts.get("male", 0),
            female=gender_counts.get("female", 0),
            other=gender_counts.get("other", 0),
        ),
        by_age_group=age_group_counts,
        with_consent=with_consent,
    )

    return overview, evaluations, users, children


@router.get("/export/excel")
async def export_excel(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
    date_from: datetime | None = Query(default=None, description="Start date filter"),
    date_to: datetime | None = Query(default=None, description="End date filter"),
) -> StreamingResponse:
    """Export reports to Excel file."""
    overview, evaluations, users, children = await _get_all_reports(
        db, date_from, date_to
    )

    excel_bytes = generate_excel_report(
        overview=overview,
        evaluations=evaluations,
        users=users,
        children=children,
        date_from=date_from,
        date_to=date_to,
    )

    filename = f"reporte_nutricrece_{datetime.now().strftime('%Y%m%d_%H%M')}.xlsx"

    return StreamingResponse(
        iter([excel_bytes]),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )


@router.get("/export/pdf")
async def export_pdf(
    db: Annotated[AsyncSession, Depends(get_db)],
    _admin: Annotated[User, Depends(require_admin)],
    date_from: datetime | None = Query(default=None, description="Start date filter"),
    date_to: datetime | None = Query(default=None, description="End date filter"),
) -> StreamingResponse:
    """Export reports to PDF file."""
    overview, evaluations, users, children = await _get_all_reports(
        db, date_from, date_to
    )

    pdf_bytes = generate_pdf_report(
        overview=overview,
        evaluations=evaluations,
        users=users,
        children=children,
        date_from=date_from,
        date_to=date_to,
    )

    filename = f"reporte_nutricrece_{datetime.now().strftime('%Y%m%d_%H%M')}.pdf"

    return StreamingResponse(
        iter([pdf_bytes]),
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"},
    )
