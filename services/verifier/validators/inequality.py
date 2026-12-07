"""Validator for inequality verification (e.g., x > 3)."""

from sympy import symbols, solve_univariate_inequality, Interval, oo, S, Ne
from sympy.core.relational import Relational, StrictGreaterThan, StrictLessThan, GreaterThan, LessThan

from ..schemas import VerificationStatus, VerificationType
from .base import BaseValidator
from .safe_parser import parse_inequality, ParseError


class InequalityValidator(BaseValidator):
    """Validates inequality solutions."""

    verification_type = VerificationType.INEQUALITY.value

    def verify(
        self,
        student_answer: str,
        expected_answer: str,
        problem_id: str = "",
        variable: str = "x",
        **kwargs,
    ) -> "VerificationResult":
        from ..schemas import VerificationResult

        start = self._time_start()

        # Parse student inequality
        student_rel, student_error = self._parse_inequality(student_answer, variable)
        if student_error:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.SYNTAX_ERROR,
                is_correct=False,
                canonical_form=student_answer,
                error_details=f"Student answer parse error: {student_error}",
                latency_ms=0,
            )

        # Parse expected inequality
        expected_rel, expected_error = self._parse_inequality(expected_answer, variable)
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

        try:
            # Get solution sets for both inequalities
            x = symbols(variable, real=True)

            student_solution = solve_univariate_inequality(student_rel, x, relational=False)
            expected_solution = solve_univariate_inequality(expected_rel, x, relational=False)

            # Compare solution sets
            is_correct = self._solution_sets_equal(student_solution, expected_solution)

            # Canonical forms
            canonical = str(student_rel)
            expected_canonical = str(expected_rel)

            status = VerificationStatus.VERIFIED_CORRECT if is_correct else VerificationStatus.VERIFIED_INCORRECT
            feedback = None if is_correct else f"Incorrect inequality solution. Expected: {expected_canonical}"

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

    def _parse_inequality(self, text: str, variable: str) -> tuple[Relational | None, str | None]:
        """Parse inequality text into SymPy Relational."""
        try:
            lhs, op, rhs = parse_inequality(text, variable)

            x = symbols(variable, real=True)
            # Substitute the variable in expressions
            lhs = lhs.subs(symbols(variable), x)
            rhs = rhs.subs(symbols(variable), x)

            if op == ">":
                return StrictGreaterThan(lhs, rhs), None
            elif op == ">=":
                return GreaterThan(lhs, rhs), None
            elif op == "<":
                return StrictLessThan(lhs, rhs), None
            elif op == "<=":
                return LessThan(lhs, rhs), None
            elif op == "!=":
                return Ne(lhs, rhs), None
            else:
                return None, f"Unknown operator: {op}"
        except ParseError as e:
            return None, e.message
        except Exception as e:
            return None, str(e)

    def _solution_sets_equal(self, sol1, sol2) -> bool:
        """Compare two solution sets for equality."""
        # Use SymPy's built-in equality for sets
        try:
            return sol1.equals(sol2)
        except Exception:
            # Fallback to string comparison
            return str(sol1) == str(sol2)

    def _time_start(self):
        import time
        return time.perf_counter()

    def _time_elapsed(self, start):
        import time
        return (time.perf_counter() - start) * 1000