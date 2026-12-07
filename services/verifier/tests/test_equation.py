"""Tests for equation solution set validator."""

import pytest

from services.verifier.validators.equation import EquationSolutionSetValidator


class TestEquationSolutionSetValidator:
    """Tests for multi-root equation solution set verification."""

    @pytest.fixture
    def validator(self):
        return EquationSolutionSetValidator()

    def test_quadratic_two_roots(self, validator):
        """Test x^2=9 -> {-3, 3}."""
        result = validator.verify("{-3, 3}", "x^2=9", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_quadratic_roots_order_independent(self, validator):
        """Test root order doesn't matter."""
        result = validator.verify("{3, -3}", "x^2=9", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_quadratic_single_root(self, validator):
        """Test (x-2)^2=0 -> {2}."""
        result = validator.verify("{2}", "(x-2)^2=0", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_linear_equation(self, validator):
        """Test 2x+4=0 -> {-2}."""
        result = validator.verify("{-2}", "2*x+4=0", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_cubic_three_roots(self, validator):
        """Test x^3-6x^2+11x-6=0 -> {1, 2, 3}."""
        result = validator.verify("{1, 2, 3}", "x^3-6*x^2+11*x-6=0", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_no_real_roots(self, validator):
        """Test x^2+1=0 -> {} (no real roots)."""
        result = validator.verify("{}", "x^2+1=0", problem_id="test-1", variable="x", domain="real")
        assert result.is_correct is True

    def test_complex_roots(self, validator):
        """Test x^2+1=0 -> {i, -i} in complex domain."""
        result = validator.verify("{I, -I}", "x^2+1=0", problem_id="test-1", variable="x", domain="complex")
        assert result.is_correct is True

    def test_explicit_set_notation(self, validator):
        """Test explicit set notation with braces."""
        result = validator.verify("{1, 2, 3}", "{1, 2, 3}", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_comma_separated_no_braces(self, validator):
        """Test comma-separated without braces."""
        result = validator.verify("1, 2, 3", "{1, 2, 3}", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_x_equals_notation(self, validator):
        """Test x = 1, 2 notation."""
        result = validator.verify("x = 1, 2", "x^2-3*x+2=0", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_incorrect_roots(self, validator):
        """Test incorrect root set."""
        result = validator.verify("{1, 4}", "x^2=9", problem_id="test-1", variable="x")
        assert result.is_correct is False

    def test_missing_root(self, validator):
        """Test missing a root."""
        result = validator.verify("{3}", "x^2=9", problem_id="test-1", variable="x")
        assert result.is_correct is False

    def test_extra_root(self, validator):
        """Test extra incorrect root."""
        result = validator.verify("{-3, 3, 0}", "x^2=9", problem_id="test-1", variable="x")
        assert result.is_correct is False

    def test_syntax_error(self, validator):
        """Test syntax error in student answer."""
        result = validator.verify("{1, 2,", "x^2=9", problem_id="test-1", variable="x")
        assert result.status.value == "syntax_error"
        assert result.is_correct is False

    def test_malicious_input(self, validator):
        """Test malicious input rejection."""
        result = validator.verify("__import__('os')", "x^2=9", problem_id="test-1", variable="x")
        assert result.status.value == "syntax_error"
        assert result.is_correct is False

    def test_rational_roots(self, validator):
        """Test rational roots (2x-1=0 -> {1/2})."""
        result = validator.verify("{1/2}", "2*x-1=0", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_decimal_roots(self, validator):
        """Test decimal roots."""
        result = validator.verify("{0.5}", "2*x-1=0", problem_id="test-1", variable="x")
        assert result.is_correct is True