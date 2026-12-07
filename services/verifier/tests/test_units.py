"""Tests for unit conversion validator."""

import pytest

from services.verifier.validators.units import UnitConversionValidator


class TestUnitConversionValidator:
    """Tests for unit conversion verification."""

    @pytest.fixture
    def validator(self):
        return UnitConversionValidator()

    def test_feet_to_inches(self, validator):
        """Test 3 ft == 36 in."""
        result = validator.verify("3", "36", problem_id="test-1", from_unit="ft", to_unit="in")
        assert result.is_correct is True

    def test_inches_to_feet(self, validator):
        """Test 36 in == 3 ft."""
        result = validator.verify("36", "3", problem_id="test-1", from_unit="in", to_unit="ft")
        assert result.is_correct is True

    def test_meters_to_centimeters(self, validator):
        """Test 1 m == 100 cm."""
        result = validator.verify("1", "100", problem_id="test-1", from_unit="m", to_unit="cm")
        assert result.is_correct is True

    def test_kilometers_to_meters(self, validator):
        """Test 1 km == 1000 m."""
        result = validator.verify("1", "1000", problem_id="test-1", from_unit="km", to_unit="m")
        assert result.is_correct is True

    def test_kilograms_to_grams(self, validator):
        """Test 1 kg == 1000 g."""
        result = validator.verify("1", "1000", problem_id="test-1", from_unit="kg", to_unit="g")
        assert result.is_correct is True

    def test_liters_to_milliliters(self, validator):
        """Test 1 L == 1000 mL."""
        result = validator.verify("1", "1000", problem_id="test-1", from_unit="l", to_unit="ml")
        assert result.is_correct is True

    def test_quarts_to_liters(self, validator):
        """Test 1 qt == 0.946352946 L (exact)."""
        result = validator.verify("1", "0.946352946", problem_id="test-1", from_unit="qt", to_unit="l")
        assert result.is_correct is True

    def test_hours_to_minutes(self, validator):
        """Test 1 hr == 60 min."""
        result = validator.verify("1", "60", problem_id="test-1", from_unit="hr", to_unit="min")
        assert result.is_correct is True

    def test_minutes_to_seconds(self, validator):
        """Test 1 min == 60 s."""
        result = validator.verify("1", "60", problem_id="test-1", from_unit="min", to_unit="s")
        assert result.is_correct is True

    def test_miles_to_feet(self, validator):
        """Test 1 mi == 5280 ft."""
        result = validator.verify("1", "5280", problem_id="test-1", from_unit="mi", to_unit="ft")
        assert result.is_correct is True

    def test_yards_to_feet(self, validator):
        """Test 1 yd == 3 ft."""
        result = validator.verify("1", "3", problem_id="test-1", from_unit="yd", to_unit="ft")
        assert result.is_correct is True

    def test_decimal_conversion(self, validator):
        """Test decimal conversion 2.5 ft == 30 in."""
        result = validator.verify("2.5", "30", problem_id="test-1", from_unit="ft", to_unit="in")
        assert result.is_correct is True

    def test_fraction_conversion(self, validator):
        """Test fraction conversion 1/2 ft == 6 in."""
        result = validator.verify("1/2", "6", problem_id="test-1", from_unit="ft", to_unit="in")
        assert result.is_correct is True

    def test_incorrect_conversion(self, validator):
        """Test incorrect conversion."""
        result = validator.verify("3", "35", problem_id="test-1", from_unit="ft", to_unit="in")
        assert result.is_correct is False

    def test_unknown_from_unit(self, validator):
        """Test unknown from unit."""
        result = validator.verify("3", "36", problem_id="test-1", from_unit="unknown", to_unit="in")
        assert result.status.value == "verification_unavailable"

    def test_unknown_to_unit(self, validator):
        """Test unknown to unit."""
        result = validator.verify("3", "36", problem_id="test-1", from_unit="ft", to_unit="unknown")
        assert result.status.value == "verification_unavailable"

    def test_syntax_error(self, validator):
        """Test syntax error in student answer."""
        result = validator.verify("3++", "36", problem_id="test-1", from_unit="ft", to_unit="in")
        assert result.status.value == "syntax_error"
        assert result.is_correct is False