"""Base validator class for all verification types."""

from abc import ABC, abstractmethod
from time import perf_counter
from typing import Any

from ..schemas import VerificationResult, VerificationStatus
from .safe_parser import ParseError, parse_math_expression


class BaseValidator(ABC):
    """Abstract base class for verification validators."""

    verification_type: str

    def __init__(self, timeout_ms: float = 3000):
        self.timeout_ms = timeout_ms

    @abstractmethod
    def verify(self, student_answer: str, expected_answer: str, **kwargs) -> VerificationResult:
        """Verify a student answer against the expected answer.

        Args:
            student_answer: Student's raw answer string
            expected_answer: Expected/canonical answer string
            **kwargs: Additional verification parameters

        Returns:
            VerificationResult with status and details
        """
        pass

    def _measure_time(self, func, *args, **kwargs) -> tuple[Any, float]:
        """Measure execution time of a function.

        Returns:
            Tuple of (result, latency_ms)
        """
        start = perf_counter()
        try:
            result = func(*args, **kwargs)
        finally:
            latency_ms = (perf_counter() - start) * 1000
        return result, latency_ms

    def _create_result(
        self,
        problem_id: str,
        status: VerificationStatus,
        is_correct: bool | None = None,
        canonical_form: str | None = None,
        expected_canonical: str | None = None,
        feedback: str | None = None,
        error_details: str | None = None,
        latency_ms: float = 0,
    ) -> VerificationResult:
        """Create a standardized verification result."""
        return VerificationResult(
            problem_id=problem_id,
            verification_type=self.verification_type,
            status=status,
            is_correct=is_correct,
            canonical_form=canonical_form,
            expected_canonical=expected_canonical,
            feedback=feedback,
            error_details=error_details,
            latency_ms=latency_ms,
        )

    def _parse_safe(
        self, expr_str: str, allowed_variables: set[str] | None = None
    ) -> tuple[Any | None, str | None, float]:
        """Safely parse an expression, returning (expr, error_msg, latency_ms)."""
        start = perf_counter()
        try:
            parsed = parse_math_expression(expr_str, allowed_variables=allowed_variables)
            latency_ms = (perf_counter() - start) * 1000
            return parsed.sympy_expr, None, latency_ms
        except ParseError as e:
            latency_ms = (perf_counter() - start) * 1000
            return None, e.message, latency_ms
        except Exception as e:
            latency_ms = (perf_counter() - start) * 1000
            return None, f"Parse error: {str(e)}", latency_ms