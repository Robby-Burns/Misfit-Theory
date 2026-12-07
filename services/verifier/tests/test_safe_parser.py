"""Tests for the safe parser module."""

import pytest

from services.verifier.validators.safe_parser import (
    parse_math_expression,
    parse_equation,
    parse_inequality,
    ParseError,
    SecurityError,
    check_malicious_input,
    MAX_INPUT_LENGTH,
    MAX_EXPONENT,
)


class TestSafeParser:
    """Tests for safe mathematical expression parsing."""

    def test_parse_simple_number(self):
        """Test parsing simple numbers."""
        result = parse_math_expression("42")
        assert result.sympy_expr == 42
        assert result.is_constant is True

    def test_parse_rational(self):
        """Test parsing rational numbers."""
        result = parse_math_expression("3/4")
        assert result.is_rational is True
        assert str(result.sympy_expr) == "3/4"

    def test_parse_decimal(self):
        """Test parsing decimal numbers."""
        result = parse_math_expression("0.75")
        assert result.is_constant is True

    def test_parse_variable(self):
        """Test parsing single variable."""
        result = parse_math_expression("x", allowed_variables={"x"})
        assert "x" in result.variables
        assert result.is_constant is False

    def test_parse_expression(self):
        """Test parsing algebraic expression."""
        result = parse_math_expression("2*x + 3", allowed_variables={"x"})
        assert "x" in result.variables

    def test_parse_implicit_multiplication(self):
        """Test implicit multiplication (2x -> 2*x)."""
        result = parse_math_expression("2x + 3", allowed_variables={"x"})
        assert "x" in result.variables

    def test_parse_exponent(self):
        """Test exponent parsing (x^2)."""
        result = parse_math_expression("x^2", allowed_variables={"x"})
        assert "x" in result.variables

    def test_parse_function(self):
        """Test function parsing (sin, cos, etc.)."""
        result = parse_math_expression("sin(x)", allowed_variables={"x"})
        assert "x" in result.variables

    def test_reject_malicious_import(self):
        """Test rejection of __import__."""
        with pytest.raises(SecurityError):
            check_malicious_input("__import__('os')")

    def test_reject_malicious_eval(self):
        """Test rejection of eval()."""
        with pytest.raises(SecurityError):
            check_malicious_input("eval('1+1')")

    def test_reject_malicious_exec(self):
        """Test rejection of exec()."""
        with pytest.raises(SecurityError):
            check_malicious_input("exec('print(1)')")

    def test_reject_malicious_os(self):
        """Test rejection of os module access."""
        with pytest.raises(SecurityError):
            check_malicious_input("os.system('ls')")

    def test_reject_malicious_subprocess(self):
        """Test rejection of subprocess."""
        with pytest.raises(SecurityError):
            check_malicious_input("subprocess.run(['ls'])")

    def test_reject_malicious_dunder(self):
        """Test rejection of dunder attribute access."""
        with pytest.raises(SecurityError):
            check_malicious_input("().__class__.__bases__")

    def test_reject_lambda(self):
        """Test rejection of lambda."""
        with pytest.raises(SecurityError):
            check_malicious_input("lambda x: x+1")

    def test_reject_long_input(self):
        """Test rejection of overly long input."""
        long_input = "x" * (MAX_INPUT_LENGTH + 1)
        with pytest.raises(ParseError):
            parse_math_expression(long_input)

    def test_reject_large_exponent(self):
        """Test rejection of large exponents."""
        with pytest.raises(ParseError):
            parse_math_expression(f"x^{MAX_EXPONENT + 1}", allowed_variables={"x"})

    def test_parse_equation(self):
        """Test parsing equations."""
        lhs, rhs = parse_equation("x^2 = 9", "x")
        assert str(lhs) == "x**2"
        assert str(rhs) == "9"

    def test_parse_equation_spaces(self):
        """Test parsing equations with spaces."""
        lhs, rhs = parse_equation("x + 2 = 5", "x")
        assert str(lhs) == "x + 2"
        assert str(rhs) == "5"

    def test_parse_inequality_greater(self):
        """Test parsing > inequality."""
        lhs, op, rhs = parse_inequality("x > 3", "x")
        assert op == ">"
        assert str(lhs) == "x"
        assert str(rhs) == "3"

    def test_parse_inequality_less_equal(self):
        """Test parsing <= inequality."""
        lhs, op, rhs = parse_inequality("2x <= 10", "x")
        assert op == "<="
        assert str(lhs) == "2*x"
        assert str(rhs) == "10"

    def test_parse_inequality_not_equal(self):
        """Test parsing != inequality."""
        lhs, op, rhs = parse_inequality("x != 5", "x")
        assert op == "!="

    def test_reject_invalid_equation(self):
        """Test rejection of non-equation."""
        with pytest.raises(ParseError):
            parse_equation("x + 2", "x")

    def test_reject_invalid_inequality(self):
        """Test rejection of non-inequality."""
        with pytest.raises(ParseError):
            parse_inequality("x + 2", "x")

    def test_disallow_unauthorized_variable(self):
        """Test rejection of unauthorized variables."""
        with pytest.raises(ParseError):
            parse_math_expression("y + 1", allowed_variables={"x"})

    def test_empty_expression_rejected(self):
        """Test rejection of empty expression."""
        with pytest.raises(ParseError):
            parse_math_expression("")

    def test_whitespace_only_rejected(self):
        """Test rejection of whitespace-only expression."""
        with pytest.raises(ParseError):
            parse_math_expression("   ")