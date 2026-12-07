"""Validator for symbolic expression equivalence (e.g., 2(x+3) == 2x+6)."""

from sympy import expand, simplify, symbols
from sympy.core.expr import Expr

from ..schemas import VerificationStatus, VerificationType
from .base import BaseValidator


class SymbolicEquivalenceValidator(BaseValidator):
    """Validates symbolic expression equivalence using algebraic simplification."""

    verification_type = VerificationType.SYMBOLIC_EQUIVALENCE.value

    def verify(
        self,
        student_answer: str,
        expected_answer: str,
        problem_id: str = "",
        variables: list[str] | None = None,
        **kwargs,
    ) -> "VerificationResult":
        from ..schemas import VerificationResult

        start = self._time_start()

        # Determine allowed variables
        allowed_vars = set(variables) if variables else None

        # Parse both expressions
        student_expr, student_error, parse_latency = self._parse_safe(
            student_answer, allowed_variables=allowed_vars
        )
        if student_error:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.SYNTAX_ERROR,
                is_correct=False,
                canonical_form=student_answer,
                error_details=f"Student answer parse error: {student_error}",
                latency_ms=parse_latency,
            )

        expected_expr, expected_error, expected_parse_latency = self._parse_safe(
            expected_answer, allowed_variables=allowed_vars
        )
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
            # Simplify both expressions
            student_simplified = simplify(student_expr)
            expected_simplified = simplify(expected_expr)

            # Use expand for polynomial expressions, but also try expand_log for logs
            from sympy import expand_log
            try:
                student_expanded = expand_log(expand(student_simplified), force=True)
                expected_expanded = expand_log(expand(expected_simplified), force=True)
            except Exception:
                # Fallback to regular expand
                student_expanded = expand(student_simplified)
                expected_expanded = expand(expected_simplified)

            # Check structural equivalence
            is_correct = student_expanded.equals(expected_expanded)

            # Generate canonical forms
            canonical = str(student_expanded)
            expected_canonical = str(expected_expanded)

            status = VerificationStatus.VERIFIED_CORRECT if is_correct else VerificationStatus.VERIFIED_INCORRECT
            feedback = None if is_correct else f"Expressions are not equivalent. Expected: {expected_canonical}"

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