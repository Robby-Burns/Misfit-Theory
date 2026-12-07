"""Integration tests for the verification engine."""

import pytest

from services.verifier.verify import VerificationEngine
from services.verifier.schemas import (
    NumericEqualityInput,
    SymbolicEquivalenceInput,
    EquationSolutionSetInput,
    InequalityInput,
    PolynomialFactoringInput,
    UnitConversionInput,
    MultipleChoiceInput,
    OrderedStepsInput,
    BatchVerificationRequest,
    VerificationType,
    VerificationStatus,
)


class TestVerificationEngine:
    """Integration tests for the verification engine."""

    @pytest.fixture
    def engine(self):
        return VerificationEngine()

    def test_numeric_equality_through_engine(self, engine):
        """Test numeric equality through engine."""
        input_data = NumericEqualityInput(
            problem_id="test-1",
            verification_type=VerificationType.NUMERIC_EQUALITY,
            student_answer="3/4",
            expected_answer="0.75",
            tolerance=1e-10,
        )
        result = engine.verify(input_data)
        assert result.is_correct is True
        assert result.status == VerificationStatus.VERIFIED_CORRECT

    def test_symbolic_equivalence_through_engine(self, engine):
        """Test symbolic equivalence through engine."""
        input_data = SymbolicEquivalenceInput(
            problem_id="test-1",
            verification_type=VerificationType.SYMBOLIC_EQUIVALENCE,
            student_answer="2(x+3)",
            expected_answer="2x+6",
            variables=["x"],
        )
        result = engine.verify(input_data)
        assert result.is_correct is True

    def test_equation_solution_set_through_engine(self, engine):
        """Test equation solution set through engine."""
        input_data = EquationSolutionSetInput(
            problem_id="test-1",
            verification_type=VerificationType.EQUATION_SOLUTION_SET,
            student_answer="{-3, 3}",
            expected_answer="x^2=9",
            variable="x",
            domain="real",
        )
        result = engine.verify(input_data)
        assert result.is_correct is True

    def test_inequality_through_engine(self, engine):
        """Test inequality through engine."""
        input_data = InequalityInput(
            problem_id="test-1",
            verification_type=VerificationType.INEQUALITY,
            student_answer="x > 3",
            expected_answer="2*x > 6",
            variable="x",
        )
        result = engine.verify(input_data)
        assert result.is_correct is True

    def test_polynomial_factoring_through_engine(self, engine):
        """Test polynomial factoring through engine."""
        input_data = PolynomialFactoringInput(
            problem_id="test-1",
            verification_type=VerificationType.POLYNOMIAL_FACTORING,
            student_answer="(x-3)(x+3)",
            expected_answer="x^2-9",
            variable="x",
        )
        result = engine.verify(input_data)
        assert result.is_correct is True

    def test_unit_conversion_through_engine(self, engine):
        """Test unit conversion through engine."""
        input_data = UnitConversionInput(
            problem_id="test-1",
            verification_type=VerificationType.UNIT_CONVERSION,
            student_answer="3",
            expected_answer="36",
            from_unit="ft",
            to_unit="in",
        )
        result = engine.verify(input_data)
        assert result.is_correct is True

    def test_multiple_choice_through_engine(self, engine):
        """Test multiple choice through engine."""
        input_data = MultipleChoiceInput(
            problem_id="test-1",
            verification_type=VerificationType.MULTIPLE_CHOICE,
            student_answer="B",
            expected_answer="",
            choices=["A", "B", "C"],
            correct_choice_index=1,
        )
        result = engine.verify(input_data)
        assert result.is_correct is True

    def test_ordered_steps_through_engine(self, engine):
        """Test ordered steps through engine."""
        input_data = OrderedStepsInput(
            problem_id="test-1",
            verification_type=VerificationType.ORDERED_STEPS,
            student_answer="Step 1\nStep 2",
            expected_answer="",
            expected_steps=["Step 1", "Step 2"],
        )
        result = engine.verify(input_data)
        assert result.is_correct is True

    def test_batch_verification(self, engine):
        """Test batch verification."""
        problems = [
            NumericEqualityInput(
                problem_id="batch-1",
                verification_type=VerificationType.NUMERIC_EQUALITY,
                student_answer="1+1",
                expected_answer="2",
            ),
            NumericEqualityInput(
                problem_id="batch-2",
                verification_type=VerificationType.NUMERIC_EQUALITY,
                student_answer="2+2",
                expected_answer="5",  # Wrong
            ),
            SymbolicEquivalenceInput(
                problem_id="batch-3",
                verification_type=VerificationType.SYMBOLIC_EQUIVALENCE,
                student_answer="x+x",
                expected_answer="2*x",
                variables=["x"],
            ),
        ]
        request = BatchVerificationRequest(problems=problems, request_id="batch-test")
        response = engine.verify_batch(request)

        assert len(response.results) == 3
        assert response.results[0].is_correct is True
        assert response.results[1].is_correct is False
        assert response.results[2].is_correct is True
        assert response.total_latency_ms > 0

    def test_unsupported_type_returns_unverified(self, engine):
        """Test unsupported type returns unverified_manual_review."""
        # Create a mock input with unsupported type
        from services.verifier.schemas import ProblemInput

        class UnsupportedInput(ProblemInput):
            verification_type: str = "unsupported_type"

        input_data = UnsupportedInput(
            problem_id="test-1",
            verification_type="unsupported_type",
            student_answer="test",
            expected_answer="test",
        )
        result = engine.verify(input_data)
        assert result.status == VerificationStatus.UNVERIFIED_MANUAL_REVIEW
        assert result.is_correct is None

    def test_get_supported_types(self, engine):
        """Test getting supported types."""
        types = engine.get_supported_types()
        assert len(types) == 8
        assert VerificationType.NUMERIC_EQUALITY in types
        assert VerificationType.SYMBOLIC_EQUIVALENCE in types
        assert VerificationType.EQUATION_SOLUTION_SET in types
        assert VerificationType.INEQUALITY in types
        assert VerificationType.POLYNOMIAL_FACTORING in types
        assert VerificationType.UNIT_CONVERSION in types
        assert VerificationType.MULTIPLE_CHOICE in types
        assert VerificationType.ORDERED_STEPS in types

    def test_latency_recorded(self, engine):
        """Test that latency is recorded in results."""
        input_data = NumericEqualityInput(
            problem_id="test-1",
            verification_type=VerificationType.NUMERIC_EQUALITY,
            student_answer="1+1",
            expected_answer="2",
        )
        result = engine.verify(input_data)
        assert result.latency_ms >= 0
        assert result.latency_ms < 1000  # Should be fast

    def test_batch_latency_recorded(self, engine):
        """Test that batch latency is recorded."""
        problems = [
            NumericEqualityInput(
                problem_id=f"batch-{i}",
                verification_type=VerificationType.NUMERIC_EQUALITY,
                student_answer="1",
                expected_answer="1",
            )
            for i in range(5)
        ]
        request = BatchVerificationRequest(problems=problems)
        response = engine.verify_batch(request)
        assert response.total_latency_ms >= 0
        for result in response.results:
            assert result.latency_ms >= 0