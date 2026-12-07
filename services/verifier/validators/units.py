"""Validator for unit/dimensional conversion verification (e.g., 3 ft == 36 in)."""

from sympy import Rational, N
from sympy.physics.units import (
    # Length
    meter, kilometer, centimeter, millimeter, inch, foot, yard, mile,
    # Mass
    kilogram, gram, pound,
    # Volume
    liter, milliliter, quart,
    # Time
    second, minute, hour, day,
    # Temperature
    kelvin,
)
from sympy.physics.units import convert_to, Quantity
from sympy.core.expr import Expr

from ..schemas import VerificationStatus, VerificationType
from .base import BaseValidator
from .safe_parser import parse_math_expression, ParseError


# Unit alias mapping for common names
UNIT_ALIASES = {
    # Length
    "m": meter, "meter": meter, "meters": meter, "metre": meter, "metres": meter,
    "km": kilometer, "kilometer": kilometer, "kilometers": kilometer,
    "cm": centimeter, "centimeter": centimeter, "centimeters": centimeter,
    "mm": millimeter, "millimeter": millimeter, "millimeters": millimeter,
    "in": inch, "inch": inch, "inches": inch,
    "ft": foot, "foot": foot, "feet": foot,
    "yd": yard, "yard": yard, "yards": yard,
    "mi": mile, "mile": mile, "miles": mile,
    # Mass
    "kg": kilogram, "kilogram": kilogram, "kilograms": kilogram,
    "g": gram, "gram": gram, "grams": gram,
    "lb": pound, "lbs": pound, "pound": pound, "pounds": pound,
    # Volume
    "l": liter, "liter": liter, "liters": liter, "litre": liter, "litres": liter,
    "ml": milliliter, "milliliter": milliliter, "milliliters": milliliter,
    "qt": quart, "quart": quart, "quarts": quart,
    # Time
    "s": second, "sec": second, "second": second, "seconds": second,
    "min": minute, "minute": minute, "minutes": minute,
    "hr": hour, "hour": hour, "hours": hour,
    "day": day, "days": day,
    # Temperature
    "k": kelvin, "kelvin": kelvin, "kelvins": kelvin,
}


class UnitConversionValidator(BaseValidator):
    """Validates unit conversions using SymPy's physics units."""

    verification_type = VerificationType.UNIT_CONVERSION.value

    def verify(
        self,
        student_answer: str,
        expected_answer: str,
        problem_id: str = "",
        from_unit: str = "",
        to_unit: str = "",
        **kwargs,
    ) -> "VerificationResult":
        from ..schemas import VerificationResult

        start = self._time_start()

        # Get unit objects
        from_unit_obj = self._get_unit(from_unit)
        to_unit_obj = self._get_unit(to_unit)

        if not from_unit_obj or not to_unit_obj:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.VERIFICATION_UNAVAILABLE,
                is_correct=None,
                canonical_form=student_answer,
                expected_canonical=expected_answer,
                error_details=f"Unknown unit: from='{from_unit}' to='{to_unit}'",
                latency_ms=self._time_elapsed(start),
            )

        # Parse student answer as numeric value
        student_expr, student_error, _ = self._parse_safe(student_answer)
        if student_error:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.SYNTAX_ERROR,
                is_correct=False,
                canonical_form=student_answer,
                error_details=f"Student answer parse error: {student_error}",
                latency_ms=0,
            )

        # Parse expected answer as numeric value
        expected_expr, expected_error, _ = self._parse_safe(expected_answer)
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
            # Convert to float for comparison
            student_val = float(N(student_expr))
            expected_val = float(N(expected_expr))

            # Create expression with units and convert
            student_expr_with_units = student_val * from_unit_obj
            converted_expr = convert_to(student_expr_with_units, to_unit_obj)

            # Extract numeric value from converted expression
            # converted_expr should be like "36*inch"
            converted_val = float(N(converted_expr / to_unit_obj))

            # Compare with tolerance
            tolerance = 1e-9
            if expected_val == 0:
                is_correct = abs(converted_val) <= tolerance
            else:
                rel_error = abs(converted_val - expected_val) / abs(expected_val)
                is_correct = rel_error <= tolerance

            # Canonical forms
            canonical = f"{converted_val} {to_unit}"
            expected_canonical = f"{expected_val} {to_unit}"

            status = VerificationStatus.VERIFIED_CORRECT if is_correct else VerificationStatus.VERIFIED_INCORRECT
            feedback = None if is_correct else f"Conversion incorrect. {student_val} {from_unit} = {converted_val:.6g} {to_unit}, expected {expected_val} {to_unit}"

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

    def _get_unit(self, unit_str: str):
        """Get SymPy unit object from string."""
        return UNIT_ALIASES.get(unit_str.lower().strip())

    def _time_start(self):
        import time
        return time.perf_counter()

    def _time_elapsed(self, start):
        import time
        return (time.perf_counter() - start) * 1000