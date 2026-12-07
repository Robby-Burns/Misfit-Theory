"""Validator for multi-root equation solution sets (e.g., x^2=9 -> {-3, 3})."""

from sympy import Eq, solveset, S, Interval, oo, symbols
from sympy.core.expr import Expr
from sympy.core.numbers import Number

from ..schemas import VerificationStatus, VerificationType
from .base import BaseValidator
from .safe_parser import parse_equation, parse_math_expression, ParseError, SecurityError


class EquationSolutionSetValidator(BaseValidator):
    """Validates equation solution sets with domain handling."""

    verification_type = VerificationType.EQUATION_SOLUTION_SET.value

    def verify(
        self,
        student_answer: str,
        expected_answer: str,
        problem_id: str = "",
        variable: str = "x",
        domain: str = "real",
        **kwargs,
    ) -> "VerificationResult":
        from ..schemas import VerificationResult

        start = self._time_start()

        # Parse student answer as a set (comma-separated values or explicit set notation)
        student_set, student_error = self._parse_solution_set(student_answer, variable)
        if student_error:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.SYNTAX_ERROR,
                is_correct=False,
                canonical_form=student_answer,
                error_details=f"Student answer parse error: {student_error}",
                latency_ms=0,
            )

        # Parse expected answer - could be equation or explicit set
        expected_set, expected_error = self._parse_expected_set(expected_answer, variable, domain)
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
            # Compare sets
            is_correct = self._sets_equal(student_set, expected_set)

            # Canonical representation
            canonical = self._format_set(student_set)
            expected_canonical = self._format_set(expected_set)

            status = VerificationStatus.VERIFIED_CORRECT if is_correct else VerificationStatus.VERIFIED_INCORRECT
            feedback = None if is_correct else f"Solution set mismatch. Expected: {expected_canonical}"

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

    def _parse_solution_set(self, text: str, variable: str) -> tuple[set, str | None]:
        """Parse a solution set from text (e.g., "{-3, 3}" or "-3, 3" or "x = -3, 3")."""
        text = text.strip()

        # Remove set braces if present
        if text.startswith("{") and text.endswith("}"):
            text = text[1:-1]

        # Split by comma
        parts = [p.strip() for p in text.split(",") if p.strip()]

        solutions = set()
        for part in parts:
            # Handle "x = value" format
            if "=" in part:
                _, val = part.split("=", 1)
                part = val.strip()

            try:
                # Allow 'i' and 'I' as imaginary unit in addition to the specified variable
                allowed_vars = {variable}
                if variable != "i":
                    allowed_vars.add("i")
                if variable != "I":
                    allowed_vars.add("I")
                parsed = parse_math_expression(part, allowed_variables=allowed_vars)
                val = parsed.sympy_expr
                if val.is_number:
                    solutions.add(val)
                else:
                    # Keep symbolic solutions
                    solutions.add(val)
            except (ParseError, SecurityError) as e:
                return set(), e.message
            except Exception as e:
                return set(), f"Parse error: {str(e)}"

        return solutions, None

    def _parse_expected_set(self, text: str, variable: str, domain: str) -> tuple[set, str | None]:
        """Parse expected answer - could be an equation or explicit set."""
        text = text.strip()

        # Check if it's an equation
        if "=" in text and not (text.startswith("{") and text.endswith("}")):
            # Parse as equation and solve
            try:
                is_complex = domain == "complex"
                lhs, rhs = parse_equation(text, variable, real=not is_complex)

                # Determine domain
                if domain == "real":
                    sympy_domain = S.Reals
                elif domain == "complex":
                    sympy_domain = S.Complexes
                elif domain == "integer":
                    sympy_domain = S.Integers
                elif domain == "rational":
                    sympy_domain = S.Rationals
                else:
                    sympy_domain = S.Reals

                # Solve equation
                x = symbols(variable, real=(domain != "complex"))
                equation = Eq(lhs, rhs)
                solution_set = solveset(equation, x, domain=sympy_domain)

                # Convert to Python set
                solutions = set()
                if solution_set.is_FiniteSet:
                    for sol in solution_set:
                        solutions.add(sol)
                elif solution_set.is_Interval:
                    # For intervals, we can't enumerate - mark as special
                    return {"__interval__": str(solution_set)}, None
                else:
                    return {"__other__": str(solution_set)}, None

                return solutions, None
            except (ParseError, SecurityError) as e:
                return set(), e.message
            except Exception as e:
                return set(), f"Parse error: {str(e)}"
        else:
            # Parse as explicit set
            return self._parse_solution_set(text, variable)

    def _sets_equal(self, set1: set, set2: set) -> bool:
        """Compare two solution sets for equality."""
        # Handle special interval/other markers
        if "__interval__" in set1 or "__interval__" in set2:
            return set1 == set2
        if "__other__" in set1 or "__other__" in set2:
            return set1 == set2

        # Normalize numbers for comparison
        norm1 = {self._normalize_number(v) for v in set1}
        norm2 = {self._normalize_number(v) for v in set2}

        return norm1 == norm2

    def _normalize_number(self, val) -> str:
        """Normalize a SymPy number for comparison."""
        from sympy import nsimplify
        try:
            simplified = nsimplify(val)
            return str(simplified)
        except Exception:
            return str(val)

    def _format_set(self, solutions: set) -> str:
        """Format a solution set for canonical display."""
        if "__interval__" in solutions:
            return solutions["__interval__"]
        if "__other__" in solutions:
            return solutions["__other__"]

        sorted_sols = sorted(solutions, key=lambda x: str(x))
        return "{" + ", ".join(str(self._normalize_number(s)) for s in sorted_sols) + "}"

    def _time_start(self):
        import time
        return time.perf_counter()

    def _time_elapsed(self, start):
        import time
        return (time.perf_counter() - start) * 1000