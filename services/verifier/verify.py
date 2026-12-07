"""Main verification engine orchestrating all validators."""

import logging
from typing import Any

from .schemas import (
    VerificationInput,
    VerificationResult,
    VerificationStatus,
    VerificationType,
    BatchVerificationRequest,
    BatchVerificationResponse,
)
from .validators import (
    NumericEqualityValidator,
    SymbolicEquivalenceValidator,
    EquationSolutionSetValidator,
    InequalityValidator,
    PolynomialFactoringValidator,
    UnitConversionValidator,
    MultipleChoiceValidator,
    OrderedStepsValidator,
)

logger = logging.getLogger(__name__)


class VerificationEngine:
    """Main verification engine that routes to appropriate validators."""

    def __init__(self, default_timeout_ms: float = 3000):
        self.default_timeout_ms = default_timeout_ms
        self._validators: dict[VerificationType, Any] = {}

        # Initialize validators
        self._register_validator(VerificationType.NUMERIC_EQUALITY, NumericEqualityValidator(default_timeout_ms))
        self._register_validator(VerificationType.SYMBOLIC_EQUIVALENCE, SymbolicEquivalenceValidator(default_timeout_ms))
        self._register_validator(VerificationType.EQUATION_SOLUTION_SET, EquationSolutionSetValidator(default_timeout_ms))
        self._register_validator(VerificationType.INEQUALITY, InequalityValidator(default_timeout_ms))
        self._register_validator(VerificationType.POLYNOMIAL_FACTORING, PolynomialFactoringValidator(default_timeout_ms))
        self._register_validator(VerificationType.UNIT_CONVERSION, UnitConversionValidator(default_timeout_ms))
        self._register_validator(VerificationType.MULTIPLE_CHOICE, MultipleChoiceValidator(default_timeout_ms))
        self._register_validator(VerificationType.ORDERED_STEPS, OrderedStepsValidator(default_timeout_ms))

    def _register_validator(self, vtype: VerificationType, validator: Any) -> None:
        """Register a validator for a verification type."""
        self._validators[vtype] = validator

    def verify(self, input_data: VerificationInput) -> VerificationResult:
        """Verify a single problem.

        Args:
            input_data: Typed verification input

        Returns:
            VerificationResult with status and details
        """
        validator = self._validators.get(input_data.verification_type)
        if not validator:
            return VerificationResult(
                problem_id=input_data.problem_id,
                verification_type=VerificationType.NUMERIC_EQUALITY,  # Use valid type for schema
                status=VerificationStatus.UNVERIFIED_MANUAL_REVIEW,
                is_correct=None,
                canonical_form=None,
                expected_canonical=None,
                feedback=f"Unsupported verification type: {input_data.verification_type}",
                error_details=f"No validator registered for {input_data.verification_type}",
                latency_ms=0,
            )

        # Extract kwargs from metadata and input fields
        kwargs = {**input_data.metadata}
        # Add specific fields based on verification type
        if input_data.verification_type == VerificationType.NUMERIC_EQUALITY:
            kwargs["tolerance"] = getattr(input_data, "tolerance", 1e-10)
        elif input_data.verification_type == VerificationType.SYMBOLIC_EQUIVALENCE:
            kwargs["variables"] = getattr(input_data, "variables", [])
        elif input_data.verification_type == VerificationType.EQUATION_SOLUTION_SET:
            kwargs["variable"] = getattr(input_data, "variable", "x")
            kwargs["domain"] = getattr(input_data, "domain", "real")
        elif input_data.verification_type == VerificationType.INEQUALITY:
            kwargs["variable"] = getattr(input_data, "variable", "x")
        elif input_data.verification_type == VerificationType.POLYNOMIAL_FACTORING:
            kwargs["variable"] = getattr(input_data, "variable", "x")
            kwargs["variables"] = getattr(input_data, "variables", None)
            kwargs["expanded_form"] = getattr(input_data, "expanded_form", None)
        elif input_data.verification_type == VerificationType.UNIT_CONVERSION:
            kwargs["from_unit"] = getattr(input_data, "from_unit", "")
            kwargs["to_unit"] = getattr(input_data, "to_unit", "")
        elif input_data.verification_type == VerificationType.MULTIPLE_CHOICE:
            kwargs["choices"] = getattr(input_data, "choices", [])
            kwargs["correct_choice_index"] = getattr(input_data, "correct_choice_index", None)
        elif input_data.verification_type == VerificationType.ORDERED_STEPS:
            kwargs["expected_steps"] = getattr(input_data, "expected_steps", [])
            kwargs["allow_partial_credit"] = getattr(input_data, "allow_partial_credit", False)

        try:
            result = validator.verify(
                student_answer=input_data.student_answer,
                expected_answer=input_data.expected_answer or "",
                problem_id=input_data.problem_id,
                **kwargs,
            )
            return result
        except Exception as e:
            logger.exception(f"Verification failed for {input_data.problem_id}")
            return VerificationResult(
                problem_id=input_data.problem_id,
                verification_type=input_data.verification_type,
                status=VerificationStatus.VERIFICATION_UNAVAILABLE,
                is_correct=None,
                canonical_form=None,
                expected_canonical=None,
                feedback=None,
                error_details=f"Internal verification error: {str(e)}",
                latency_ms=0,
            )

    def verify_batch(self, request: BatchVerificationRequest) -> BatchVerificationResponse:
        """Verify multiple problems in batch.

        Args:
            request: Batch verification request

        Returns:
            BatchVerificationResponse with all results
        """
        import time
        start = time.perf_counter()

        results = []
        for problem in request.problems:
            result = self.verify(problem)
            results.append(result)

        total_latency = (time.perf_counter() - start) * 1000
        return BatchVerificationResponse(
            results=results,
            request_id=request.request_id,
            total_latency_ms=total_latency,
        )

    def get_supported_types(self) -> list[VerificationType]:
        """Get list of supported verification types."""
        return list(self._validators.keys())


# Global engine instance
_engine: VerificationEngine | None = None


def get_engine() -> VerificationEngine:
    """Get or create the global verification engine."""
    global _engine
    if _engine is None:
        _engine = VerificationEngine()
    return _engine


def verify(input_data: VerificationInput) -> VerificationResult:
    """Convenience function for single verification."""
    return get_engine().verify(input_data)


def verify_batch(request: BatchVerificationRequest) -> BatchVerificationResponse:
    """Convenience function for batch verification."""
    return get_engine().verify_batch(request)