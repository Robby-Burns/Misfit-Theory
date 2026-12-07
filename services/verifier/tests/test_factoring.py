"""Tests for polynomial factoring validator."""

import pytest

from services.verifier.validators.factoring import PolynomialFactoringValidator


class TestPolynomialFactoringValidator:
    """Tests for polynomial factoring verification."""

    @pytest.fixture
    def validator(self):
        return PolynomialFactoringValidator()

    def test_difference_of_squares(self, validator):
        """Test (x-3)(x+3) == x^2-9."""
        result = validator.verify("(x-3)(x+3)", "x^2-9", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_perfect_square_trinomial(self, validator):
        """Test (x+2)^2 == x^2+4x+4."""
        result = validator.verify("(x+2)^2", "x^2+4*x+4", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_simple_factoring(self, validator):
        """Test x(x+1) == x^2+x."""
        result = validator.verify("x(x+1)", "x^2+x", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_trinomial_factoring(self, validator):
        """Test (x+2)(x+3) == x^2+5x+6."""
        result = validator.verify("(x+2)(x+3)", "x^2+5*x+6", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_factoring_with_gcf(self, validator):
        """Test 2x(x+3) == 2x^2+6x."""
        result = validator.verify("2*x*(x+3)", "2*x^2+6*x", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_cubic_factoring(self, validator):
        """Test (x-1)(x-2)(x-3) == x^3-6x^2+11x-6."""
        result = validator.verify("(x-1)*(x-2)*(x-3)", "x^3-6*x^2+11*x-6", problem_id="test-1", variable="x")
        assert result.is_correct is True

    def test_expanded_form_not_factored(self, validator):
        """Test expanded form is mathematically correct but not factored."""
        result = validator.verify("x^2-9", "x^2-9", problem_id="test-1", variable="x")
        # Should be correct but with feedback about not being factored
        assert result.is_correct is True
        assert result.feedback is not None
        assert "not in factored form" in result.feedback.lower()

    def test_incorrect_factoring(self, validator):
        """Test incorrect factorization."""
        result = validator.verify("(x-2)(x+2)", "x^2-9", problem_id="test-1", variable="x")
        assert result.is_correct is False

    def test_wrong_signs(self, validator):
        """Test wrong signs in factors."""
        result = validator.verify("(x+3)(x+3)", "x^2-9", problem_id="test-1", variable="x")
        assert result.is_correct is False

    def test_with_expanded_form_reference(self, validator):
        """Test with explicit expanded form reference."""
        result = validator.verify(
            "(x-3)(x+3)",
            "x^2-9",
            problem_id="test-1",
            variable="x",
            expanded_form="x^2-9",
        )
        assert result.is_correct is True

    def test_multivariate_factoring(self, validator):
        """Test multivariate factoring (x+y)(x-y) == x^2-y^2."""
        result = validator.verify("(x+y)(x-y)", "x^2-y^2", problem_id="test-1", variables=["x", "y"])
        assert result.is_correct is True

    def test_syntax_error(self, validator):
        """Test syntax error."""
        result = validator.verify("(x-3)(x+", "x^2-9", problem_id="test-1", variable="x")
        assert result.status.value == "syntax_error"
        assert result.is_correct is False

    def test_malicious_input(self, validator):
        """Test malicious input rejection."""
        result = validator.verify("__import__('os')", "x^2-9", problem_id="test-1", variable="x")
        assert result.status.value == "syntax_error"
        assert result.is_correct is False