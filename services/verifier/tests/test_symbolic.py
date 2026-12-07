"""Tests for symbolic equivalence validator."""

import pytest

from services.verifier.validators.symbolic import SymbolicEquivalenceValidator


class TestSymbolicEquivalenceValidator:
    """Tests for symbolic expression equivalence verification."""

    @pytest.fixture
    def validator(self):
        return SymbolicEquivalenceValidator()

    def test_distributive_property(self, validator):
        """Test 2(x+3) == 2x+6."""
        result = validator.verify("2(x+3)", "2*x+6", problem_id="test-1", variables=["x"])
        assert result.is_correct is True

    def test_commutative_addition(self, validator):
        """Test x+y == y+x."""
        result = validator.verify("x+y", "y+x", problem_id="test-1", variables=["x", "y"])
        assert result.is_correct is True

    def test_commutative_multiplication(self, validator):
        """Test x*y == y*x."""
        result = validator.verify("x*y", "y*x", problem_id="test-1", variables=["x", "y"])
        assert result.is_correct is True

    def test_associative_addition(self, validator):
        """Test (x+y)+z == x+(y+z)."""
        result = validator.verify("(x+y)+z", "x+(y+z)", problem_id="test-1", variables=["x", "y", "z"])
        assert result.is_correct is True

    def test_power_rules(self, validator):
        """Test (x^2)^3 == x^6."""
        result = validator.verify("(x^2)^3", "x^6", problem_id="test-1", variables=["x"])
        assert result.is_correct is True

    def test_difference_of_squares(self, validator):
        """Test (x-3)(x+3) == x^2-9."""
        result = validator.verify("(x-3)(x+3)", "x^2-9", problem_id="test-1", variables=["x"])
        assert result.is_correct is True

    def test_factoring(self, validator):
        """Test x^2-9 == (x-3)(x+3)."""
        result = validator.verify("x^2-9", "(x-3)(x+3)", problem_id="test-1", variables=["x"])
        assert result.is_correct is True

    def test_trig_identity(self, validator):
        """Test sin^2(x) + cos^2(x) == 1."""
        result = validator.verify("sin(x)^2 + cos(x)^2", "1", problem_id="test-1", variables=["x"])
        assert result.is_correct is True

    def test_log_property(self, validator):
        """Test log(a*b) == log(a) + log(b)."""
        result = validator.verify("log(a*b)", "log(a)+log(b)", problem_id="test-1", variables=["a", "b"])
        assert result.is_correct is True

    def test_equivalent_forms(self, validator):
        """Test equivalent forms with different representations."""
        result = validator.verify("x*x + 2*x + 1", "(x+1)^2", problem_id="test-1", variables=["x"])
        assert result.is_correct is True

    def test_not_equivalent(self, validator):
        """Test non-equivalent expressions."""
        result = validator.verify("x+1", "x+2", problem_id="test-1", variables=["x"])
        assert result.is_correct is False

    def test_different_variables(self, validator):
        """Test expressions with different variables."""
        result = validator.verify("x+1", "y+1", problem_id="test-1", variables=["x", "y"])
        assert result.is_correct is False

    def test_syntax_error(self, validator):
        """Test syntax error handling."""
        result = validator.verify("2+*x", "2*x", problem_id="test-1", variables=["x"])
        assert result.status.value == "syntax_error"
        assert result.is_correct is False

    def test_malicious_input(self, validator):
        """Test malicious input rejection."""
        result = validator.verify("__import__('os')", "0", problem_id="test-1", variables=["x"])
        assert result.status.value == "syntax_error"
        assert result.is_correct is False

    def test_unauthorized_variable(self, validator):
        """Test unauthorized variable rejection."""
        result = validator.verify("y+1", "x+1", problem_id="test-1", variables=["x"])
        assert result.status.value == "syntax_error"
        assert result.is_correct is False

    def test_constant_expressions(self, validator):
        """Test constant expression equivalence."""
        result = validator.verify("2+3", "5", problem_id="test-1")
        assert result.is_correct is True

    def test_nested_expressions(self, validator):
        """Test deeply nested expressions."""
        result = validator.verify("((x+1)+2)+3", "x+6", problem_id="test-1", variables=["x"])
        assert result.is_correct is True