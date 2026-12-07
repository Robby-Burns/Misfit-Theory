"""Validator for numeric/rational equality (e.g., 3/4 == 0.75)."""

from sympy import Rational, nsimplify, N
from sympy.core.numbers import Float

from ..schemas import VerificationStatus, VerificationType
from .base import BaseValidator


class NumericEqualityValidator(BaseValidator):
    """Validates numeric and rational equality with tolerance."""

    verification_type = VerificationType.NUMERIC_EQUALITY.value

    def verify(
        self,
        student_answer: str,
        expected_answer: str,
        problem_id: str = "",
        tolerance: float = 1e-10,
        **kwargs,
    ) -> "VerificationResult":
        from ..schemas import VerificationResult

        start = self._time_start()

        # Parse both expressions
        student_expr, student_error, parse_latency = self._parse_safe(student_answer)
        if student_error:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.SYNTAX_ERROR,
                is_correct=False,
                canonical_form=student_answer,
                error_details=f"Student answer parse error: {student_error}",
                latency_ms=parse_latency,
            )

        expected_expr, expected_error, expected_parse_latency = self._parse_safe(expected_answer)
        if expected_error:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.SYNTAX_ERROR,
                is_correct=False,
                canonical_form=student_answer,
                expected_canonical=expected_answer,
                error_details=f"Expected answer parse error: {expected_error}",
                latency_ms=parse_latency + expected_parse_latency,
            )

        try:
            # Convert to numeric values for comparison
            student_val = N(student_expr)
            expected_val = N(expected_expr)

            # Check if both are rational (exact comparison possible)
            if student_expr.is_rational and expected_expr.is_rational:
                student_rational = Rational(student_expr)
                expected_rational = Rational(expected_expr)
                if student_rational == expected_rational:
                    is_correct = True
                else:
                    # Use tolerance-based comparison for close rationals
                    student_float = float(student_val)
                    expected_float = float(expected_val)
                    if expected_float == 0:
                        is_correct = abs(student_float) <= tolerance
                    else:
                        rel_error = abs(student_float - expected_float) / abs(expected_float)
                        is_correct = rel_error <= tolerance
                canonical = str(student_rational)
                expected_canonical = str(expected_rational)
            else:
                # Float comparison with tolerance
                student_float = float(student_val)
                expected_float = float(expected_val)

                if expected_float == 0:
                    # Absolute tolerance for zero
                    is_correct = abs(student_float) <= tolerance
                else:
                    # Relative tolerance
                    rel_error = abs(student_float - expected_float) / abs(expected_float)
                    is_correct = rel_error <= tolerance

                canonical = str(student_val)
                expected_canonical = str(expected_val)

            status = VerificationStatus.VERIFIED_CORRECT if is_correct else VerificationStatus.VERIFIED_INCORRECT
            feedback = None if is_correct else f"Expected {expected_canonical}, got {canonical}"

        except Exception as e:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.VERIFICATION_UNAVAILABLE,
                is_correct=None,
                canonical_form=student_answer,
                expected_canonical=expected_answer,
                error_details=f"Verification error: {str(e)}",
                latency_ms=self._time_elapsed(start),
            )

        return self._create_result(
            problem_id=problem_id,
            status=status,
            is_correct=is_correct,
            canonical_form=canonical,
            expected_canonical=expected_canonical,
            feedback=feedback,
            latency_ms=self._time_elapsed(start),
        )

    def _time_start(self):
        import time
        return time.perf_counter()

    def _time_elapsed(self, start):
        import time
        return (time.perf_counter() - start) * 1000