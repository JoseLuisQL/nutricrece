"""Simulation module for evaluation results when ML model is not available."""

import random
from dataclasses import dataclass
from datetime import UTC, datetime

from ..models.evaluation import Diagnosis, RiskLevel


@dataclass
class SimulationResult:
    """Result of a simulated evaluation."""

    probability: float
    diagnosis: Diagnosis
    risk_level: RiskLevel
    is_simulation: bool
    evaluated_at: datetime


def calculate_risk_level(probability: float) -> RiskLevel:
    """Calculate risk level based on probability.

    Risk levels are calculated as follows:
    - 0-25%: very_low
    - 26-50%: low
    - 51-75%: medium
    - 76-100%: high

    Args:
        probability: Probability value between 0 and 100.

    Returns:
        RiskLevel enum value corresponding to the probability.
    """
    if probability <= 25:
        return RiskLevel.very_low
    elif probability <= 50:
        return RiskLevel.low
    elif probability <= 75:
        return RiskLevel.medium
    else:
        return RiskLevel.high


def simulate_evaluation() -> SimulationResult:
    """Generate a simulated evaluation result with random values.

    This function is used for testing purposes when the ML model is not
    available. It generates random results following the same structure
    as a real evaluation.

    The simulation generates:
    - A random probability between 0 and 100
    - A diagnosis based on threshold (>50 = positive, <=50 = negative)
    - A risk level calculated from the probability
    - is_simulation flag set to True
    - Current timestamp as evaluated_at

    Returns:
        SimulationResult with random values.
    """
    # Generate random probability between 0 and 100
    probability = random.uniform(0, 100)

    # Diagnosis based on threshold: >50 = positive
    diagnosis = Diagnosis.positive if probability > 50 else Diagnosis.negative

    # Calculate risk level based on probability
    risk_level = calculate_risk_level(probability)

    return SimulationResult(
        probability=round(probability, 2),
        diagnosis=diagnosis,
        risk_level=risk_level,
        is_simulation=True,
        evaluated_at=datetime.now(UTC),
    )
