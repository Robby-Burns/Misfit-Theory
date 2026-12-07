"""Tests for numeric equality validator."""

import pytest

from services.verifier.validators.numeric import NumericEqualityValidator


class TestNumericEqualityValidator:
    """Tests for numeric/rational equality verification."""

    @pytest.fixture
    def validator(self):
        return NumericEqualityValidator()

    def test_integer_equality(self, validator):
        """Test integer equality."""
        result = validator.verify("42", "42", problem_id="test-1")
        assert result.is_correct is True
        assert result.status.value == "verified_correct"

    def test_integer_inequality(self, validator):
        """Test integer inequality."""
        result = validator.verify("42", "43", problem_id="test-1")
        assert result.is_correct is False
        assert result.status.value == "verified_incorrect"

    def test_rational_equality(self, validator):
        """Test rational equality (3/4 == 0.75)."""
        result = validator.verify("3/4", "0.75", problem_id="test-1")
        assert result.is_correct is True

    def test_rational_equality_fraction(self, validator):
        """Test rational equality with fractions."""
        result = validator.verify("1/2", "2/4", problem_id="test-1")
        assert result.is_correct is True

    def test_decimal_equality(self, validator):
        """Test decimal equality."""
        result = validator.verify("0.5", "0.5", problem_id="test-1")
        assert result.is_correct is True

    def test_decimal_tolerance(self, validator):
        """Test decimal comparison with tolerance."""
        result = validator.verify("0.3333333333", "1/3", problem_id="test-1", tolerance=1e-9)
        assert result.is_correct is True

    def test_decimal_outside_tolerance(self, validator):
        """Test decimal outside tolerance."""
        result = validator.verify("0.33", "1/3", problem_id="test-1", tolerance=1e-9)
        assert result.is_correct is False

    def test_scientific_notation(self, validator):
        """Test scientific notation."""
        result = validator.verify("1e2", "100", problem_id="test-1")
        assert result.is_correct is True

    def test_negative_numbers(self, validator):
        """Test negative number equality."""
        result = validator.verify("-5", "-5", problem_id="test-1")
        assert result.is_correct is True

    def test_expression_evaluation(self, validator):
        """Test expression evaluation (2+3 == 5)."""
        result = validator.verify("2+3", "5", problem_id="test-1")
        assert result.is_correct is True

    def test_complex_expression(self, validator):
        """Test complex expression equality."""
        result = validator.verify("2*(3+4)", "14", problem_id="test-1")
        assert result.is_correct is True

    def test_zero_tolerance(self, validator):
        """Test comparison with zero."""
        result = validator.verify("0", "0.0", problem_id="test-1")
        assert result.is_correct is True

    def test_very_small_numbers(self, validator):
        """Test very small numbers."""
        result = validator.verify("1e-10", "0.0000000001", problem_id="test-1")
        assert result.is_correct is True

    def test_syntax_error_student(self, validator):
        """Test syntax error in student answer."""
        result = validator.verify("2+*3", "5", problem_id="test-1")
        assert result.status.value == "syntax_error"
        assert result.is_correct is False

    def test_syntax_error_expected(self, validator):
        """Test syntax error in expected answer."""
        result = validator.verify("5", "2+*3", problem_id="test-1")
        assert result.status.value == "syntax_error"
        assert result.is_correct is False

    def test_malicious_input_rejected(self, validator):
        """Test malicious input is rejected."""
        result = validator.verify("__import__('os')", "0", problem_id="test-1")
        assert result.status.value == "syntax_error"
        assert result.is_correct is False

    def test_empty_student_answer(self, validator):
        """Test empty student answer."""
        result = validator.verify("", "5", problem_id="test-1")
        assert result.status.value == "syntax_error"
        assert result.is_correct is False

    def test_pi_constant(self, validator):
        """Test pi constant."""
        result = validator.verify("pi", "3.141592653589793", problem_id="test-1")
        assert result.is_correct is True

    def test_e_constant(self, validator):
        """Test E constant (Euler's number)."""
        result = validator.verify("E", "2.718281828459045", problem_id="test-1")
        assert result.is_correct is True