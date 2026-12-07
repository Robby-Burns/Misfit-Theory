"""Validator for polynomial factoring verification (e.g., (x-3)(x+3))."""

from sympy import expand, factor, Poly, symbols
from sympy.core.expr import Expr

from ..schemas import VerificationStatus, VerificationType
from .base import BaseValidator
from .safe_parser import parse_math_expression, ParseError


class PolynomialFactoringValidator(BaseValidator):
    """Validates polynomial factoring equivalence."""

    verification_type = VerificationType.POLYNOMIAL_FACTORING.value

    def verify(
        self,
        student_answer: str,
        expected_answer: str,
        problem_id: str = "",
        variable: str = "x",
        variables: list[str] | None = None,
        expanded_form: str | None = None,
        **kwargs,
    ) -> "VerificationResult":
        from ..schemas import VerificationResult

        start = self._time_start()

        allowed_vars = set(variables) if variables else {variable}

        # Parse student factored form
        student_expr, student_error, _ = self._parse_safe(student_answer, allowed_variables=allowed_vars)
        if student_error:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.SYNTAX_ERROR,
                is_correct=False,
                canonical_form=student_answer,
                error_details=f"Student answer parse error: {student_error}",
                latency_ms=0,
            )

        # Parse expected answer (could be factored or expanded)
        expected_expr, expected_error, _ = self._parse_safe(expected_answer, allowed_variables=allowed_vars)
        if expected_error:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.SYNTAX_ERROR,
                is_correct=False,
                canonical_form=student_answer,
                expected_canonical=expected_answer,
                error_details=f"Expected answer parse error: {expected_error}",
                latency_ms=0,
            )

        # If expanded_form provided, use it as the reference
        reference_expr = None
        if expanded_form:
            ref_expr, ref_error, _ = self._parse_safe(expanded_form, allowed_variables=allowed_vars)
            if not ref_error:
                reference_expr = ref_expr

        try:
            # Expand both student and expected to compare
            student_expanded = expand(student_expr)
            expected_expanded = expand(expected_expr)

            # If reference provided, compare against reference
            if reference_expr is not None:
                reference_expanded = expand(reference_expr)
                is_correct = student_expanded.equals(reference_expanded)
            else:
                is_correct = student_expanded.equals(expected_expanded)

            # Also verify student answer is actually factored (not just expanded form)
            # A factored form should have Mul or Pow at top level, not just Add
            is_factored = self._is_factored_form(student_expr)

            # Generate canonical factored form
            x = symbols(variable)
            canonical_factored = str(factor(student_expanded, x))
            expected_factored = str(factor(expected_expanded, x))

            # If not factored form but mathematically correct, still correct but with feedback
            if is_correct and not is_factored:
                status = VerificationStatus.VERIFIED_CORRECT
                feedback = "Correct but not in factored form"
            elif is_correct:
                status = VerificationStatus.VERIFIED_CORRECT
                feedback = None
            else:
                status = VerificationStatus.VERIFIED_INCORRECT
                feedback = f"Incorrect factorization. Expected: {expected_factored}"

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
            canonical_form=canonical_factored,
            expected_canonical=expected_factored,
            feedback=feedback,
            latency_ms=self._time_elapsed(start),
        )

    def _is_factored_form(self, expr: Expr) -> bool:
        """Check if expression is in factored form (product of factors)."""
        from sympy import Mul, Pow, Add

        # Expanded form is typically an Add (sum of terms)
        # Factored form is typically a Mul (product) or Pow
        if isinstance(expr, Mul):
            return True
        if isinstance(expr, Pow):
            return True
        # Single term is technically factored
        if not isinstance(expr, Add):
            return True
        return False

    def _time_start(self):
        import time
        return time.perf_counter()

    def _time_elapsed(self, start):
        import time
        return (time.perf_counter() - start) * 1000