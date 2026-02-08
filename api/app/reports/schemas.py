"""Reports schemas for response validation."""

from pydantic import BaseModel


class OverviewReport(BaseModel):
    """General system statistics."""

    total_users: int
    total_children: int
    total_evaluations: int
    positive_evaluations: int
    negative_evaluations: int
    simulation_evaluations: int
    active_users_last_30_days: int


class DiagnosisCount(BaseModel):
    """Diagnosis count breakdown."""

    positive: int
    negative: int


class RiskLevelCount(BaseModel):
    """Risk level count breakdown."""

    very_low: int
    low: int
    medium: int
    high: int


class MonthlyCount(BaseModel):
    """Monthly count data point."""

    month: str
    count: int


class EvaluationsReport(BaseModel):
    """Detailed evaluations metrics."""

    by_diagnosis: DiagnosisCount
    by_risk_level: RiskLevelCount
    by_month: list[MonthlyCount]
    average_probability: float
    total: int


class RoleCount(BaseModel):
    """User count by role."""

    parent: int
    health_tech: int
    nutritionist: int
    researcher: int
    admin: int


class UsersReport(BaseModel):
    """User statistics by role and status."""

    by_role: RoleCount
    active_count: int
    inactive_count: int
    new_users_last_30_days: int
    total: int


class GenderCount(BaseModel):
    """Children count by gender."""

    male: int
    female: int
    other: int


class AgeGroupCount(BaseModel):
    """Children count by age group."""

    range: str
    count: int


class ChildrenReport(BaseModel):
    """Children registration metrics."""

    total: int
    by_gender: GenderCount
    by_age_group: list[AgeGroupCount]
    with_consent: int


class PeriodCount(BaseModel):
    """Count data for a specific period."""

    date: str
    count: int


class TrendsReport(BaseModel):
    """Temporal trends for evaluations and registrations."""

    evaluations_by_period: list[PeriodCount]
    registrations_by_period: list[PeriodCount]
    period_type: str
