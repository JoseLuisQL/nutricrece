"""Tests for the simulation module."""

from app.ml.simulator import (
    SimulationResult,
    calculate_risk_level,
    simulate_evaluation,
)
from app.models.evaluation import Diagnosis, RiskLevel


class TestCalculateRiskLevel:
    """Tests for calculate_risk_level function."""

    def test_very_low_risk_at_zero(self):
        """Test that probability 0 returns very_low risk."""
        assert calculate_risk_level(0) == RiskLevel.very_low

    def test_very_low_risk_at_25(self):
        """Test that probability 25 returns very_low risk."""
        assert calculate_risk_level(25) == RiskLevel.very_low

    def test_low_risk_at_26(self):
        """Test that probability 26 returns low risk."""
        assert calculate_risk_level(26) == RiskLevel.low

    def test_low_risk_at_50(self):
        """Test that probability 50 returns low risk."""
        assert calculate_risk_level(50) == RiskLevel.low

    def test_medium_risk_at_51(self):
        """Test that probability 51 returns medium risk."""
        assert calculate_risk_level(51) == RiskLevel.medium

    def test_medium_risk_at_75(self):
        """Test that probability 75 returns medium risk."""
        assert calculate_risk_level(75) == RiskLevel.medium

    def test_high_risk_at_76(self):
        """Test that probability 76 returns high risk."""
        assert calculate_risk_level(76) == RiskLevel.high

    def test_high_risk_at_100(self):
        """Test that probability 100 returns high risk."""
        assert calculate_risk_level(100) == RiskLevel.high


class TestSimulateEvaluation:
    """Tests for simulate_evaluation function."""

    def test_returns_simulation_result(self):
        """Test that simulate_evaluation returns a SimulationResult."""
        result = simulate_evaluation()
        assert isinstance(result, SimulationResult)

    def test_probability_in_range(self):
        """Test that probability is between 0 and 100."""
        # Run multiple times to check randomness
        for _ in range(100):
            result = simulate_evaluation()
            assert 0 <= result.probability <= 100

    def test_probability_is_rounded(self):
        """Test that probability is rounded to 2 decimal places."""
        result = simulate_evaluation()
        # Check that rounding to 2 decimals doesn't change the value
        assert result.probability == round(result.probability, 2)

    def test_positive_diagnosis_above_50(self):
        """Test that diagnosis is positive when probability > 50."""
        # Use mock to control randomness
        import random

        random.seed(42)
        # Run multiple times to verify diagnosis logic
        for _ in range(100):
            result = simulate_evaluation()
            if result.probability > 50:
                assert result.diagnosis == Diagnosis.positive
            else:
                assert result.diagnosis == Diagnosis.negative

    def test_negative_diagnosis_at_or_below_50(self):
        """Test that diagnosis is negative when probability <= 50."""
        import random

        random.seed(123)
        for _ in range(100):
            result = simulate_evaluation()
            if result.probability <= 50:
                assert result.diagnosis == Diagnosis.negative
            else:
                assert result.diagnosis == Diagnosis.positive

    def test_is_simulation_always_true(self):
        """Test that is_simulation flag is always True."""
        for _ in range(10):
            result = simulate_evaluation()
            assert result.is_simulation is True

    def test_evaluated_at_is_set(self):
        """Test that evaluated_at timestamp is set."""
        from datetime import UTC, datetime

        before = datetime.now(UTC)
        result = simulate_evaluation()
        after = datetime.now(UTC)

        assert result.evaluated_at is not None
        assert before <= result.evaluated_at <= after

    def test_risk_level_matches_probability(self):
        """Test that risk level is correctly calculated from probability."""
        import random

        random.seed(999)
        for _ in range(100):
            result = simulate_evaluation()
            expected_risk = calculate_risk_level(result.probability)
            assert result.risk_level == expected_risk

    def test_diagnosis_is_valid_enum(self):
        """Test that diagnosis is a valid Diagnosis enum."""
        result = simulate_evaluation()
        assert isinstance(result.diagnosis, Diagnosis)
        assert result.diagnosis in [Diagnosis.positive, Diagnosis.negative]

    def test_risk_level_is_valid_enum(self):
        """Test that risk level is a valid RiskLevel enum."""
        result = simulate_evaluation()
        assert isinstance(result.risk_level, RiskLevel)
        assert result.risk_level in [
            RiskLevel.very_low,
            RiskLevel.low,
            RiskLevel.medium,
            RiskLevel.high,
        ]

    def test_randomness_generates_different_results(self):
        """Test that multiple calls generate different results."""
        results = [simulate_evaluation().probability for _ in range(10)]
        # Check that not all results are the same (very unlikely with random)
        assert len(set(results)) > 1, "All probabilities should not be identical"


class TestSimulationResultDataclass:
    """Tests for SimulationResult dataclass."""

    def test_dataclass_has_all_fields(self):
        """Test that SimulationResult has all required fields."""
        from datetime import UTC, datetime

        result = SimulationResult(
            probability=75.5,
            diagnosis=Diagnosis.positive,
            risk_level=RiskLevel.medium,
            is_simulation=True,
            evaluated_at=datetime.now(UTC),
        )

        assert result.probability == 75.5
        assert result.diagnosis == Diagnosis.positive
        assert result.risk_level == RiskLevel.medium
        assert result.is_simulation is True
        assert result.evaluated_at is not None

    def test_dataclass_can_be_created_with_negative_diagnosis(self):
        """Test SimulationResult with negative diagnosis."""
        from datetime import UTC, datetime

        result = SimulationResult(
            probability=30.0,
            diagnosis=Diagnosis.negative,
            risk_level=RiskLevel.low,
            is_simulation=True,
            evaluated_at=datetime.now(UTC),
        )

        assert result.diagnosis == Diagnosis.negative
        assert result.risk_level == RiskLevel.low
