"""Safe AST parser for mathematical expressions.

This module provides restricted parsing of mathematical expressions using SymPy's
parsing utilities with explicit allowed transformations. No eval() or exec() is used.
"""

import ast
import re
from dataclasses import dataclass
from typing import Any

from sympy import SympifyError, sympify
from sympy.parsing.sympy_parser import (
    parse_expr,
    standard_transformations,
    implicit_multiplication_application,
    function_exponentiation,
    convert_xor,
    rationalize,
)

from ..schemas import VerificationType


# Maximum allowed AST depth to prevent stack exhaustion
MAX_AST_DEPTH = 50
# Maximum allowed exponent value to prevent resource exhaustion
MAX_EXPONENT = 1000
# Maximum number of nodes in parsed expression
MAX_AST_NODES = 5000
# Maximum string length for input
MAX_INPUT_LENGTH = 2000

# Allowed SymPy transformations for safe parsing
SAFE_TRANSFORMATIONS = (
    standard_transformations
    + (implicit_multiplication_application,)
    + (function_exponentiation,)
    + (convert_xor,)
    + (rationalize,)
)

# Regex patterns for detecting malicious constructs
MALICIOUS_PATTERNS = [
    r"__import__",
    r"__builtins__",
    r"__globals__",
    r"__locals__",
    r"eval\s*\(",
    r"exec\s*\(",
    r"compile\s*\(",
    r"open\s*\(",
    r"subprocess",
    r"os\.",
    r"sys\.",
    r"getattr\s*\(",
    r"setattr\s*\(",
    r"delattr\s*\(",
    r"__class__",
    r"__bases__",
    r"__subclasses__",
    r"__mro__",
    r"lambda\s+[^:]+:",
    r"yield\s+from",
    r"await\s+",
    r"async\s+",
]


class ParseError(Exception):
    """Raised when expression parsing fails."""

    def __init__(self, message: str, position: int | None = None):
        self.message = message
        self.position = position
        super().__init__(message)


class SecurityError(Exception):
    """Raised when malicious input is detected."""

    def __init__(self, message: str, pattern: str | None = None):
        self.message = message
        self.pattern = pattern
        super().__init__(message)


@dataclass
class ParsedExpression:
    """Result of parsing a mathematical expression."""

    sympy_expr: Any
    original: str
    variables: set[str]
    is_rational: bool
    is_constant: bool


def check_malicious_input(text: str) -> None:
    """Check for malicious patterns in input text.

    Args:
        text: Input string to check

    Raises:
        SecurityError: If malicious pattern is detected
    """
    for pattern in MALICIOUS_PATTERNS:
        if re.search(pattern, text, re.IGNORECASE):
            raise SecurityError(f"Malicious pattern detected: {pattern}", pattern=pattern)


def validate_ast_depth(node: ast.AST, current_depth: int = 0) -> int:
    """Recursively validate AST depth and count nodes.

    Args:
        node: AST node to validate
        current_depth: Current recursion depth

    Returns:
        Total node count

    Raises:
        ParseError: If depth or node count exceeds limits
    """
    if current_depth > MAX_AST_DEPTH:
        raise ParseError(f"AST depth exceeds maximum of {MAX_AST_DEPTH}")

    count = 1
    for child in ast.iter_child_nodes(node):
        count += validate_ast_depth(child, current_depth + 1)
        if count > MAX_AST_NODES:
            raise ParseError(f"AST node count exceeds maximum of {MAX_AST_NODES}")
    return count


def check_exponent_bounds(expr: Any) -> None:
    """Check that exponents in expression are within bounds.

    Args:
        expr: SymPy expression to check

    Raises:
        ParseError: If exponent exceeds maximum allowed value
    """
    from sympy import Pow, Integer

    for subexpr in expr.atoms(Pow):
        if subexpr.exp.is_number:
            exp_val = abs(int(subexpr.exp))
            if exp_val > MAX_EXPONENT:
                raise ParseError(f"Exponent {exp_val} exceeds maximum allowed value of {MAX_EXPONENT}")


def _validate_sympy_expr_depth(expr: Any, current_depth: int = 0) -> int:
    """Recursively validate SymPy expression tree depth.

    Args:
        expr: SymPy expression to validate
        current_depth: Current recursion depth

    Returns:
        Maximum depth

    Raises:
        ParseError: If depth exceeds maximum
    """
    if current_depth > MAX_AST_DEPTH:
        raise ParseError(f"Expression tree depth exceeds maximum of {MAX_AST_DEPTH}")

    if not expr.args:
        return current_depth

    max_depth = current_depth
    for arg in expr.args:
        depth = _validate_sympy_expr_depth(arg, current_depth + 1)
        max_depth = max(max_depth, depth)
    return max_depth


def _validate_sympy_expr_node_count(expr: Any) -> int:
    """Count nodes in SymPy expression tree.

    Args:
        expr: SymPy expression to validate

    Returns:
        Total node count

    Raises:
        ParseError: If node count exceeds maximum
    """
    count = 1
    for arg in expr.args:
        count += _validate_sympy_expr_node_count(arg)
        if count > MAX_AST_NODES:
            raise ParseError(f"Expression tree node count exceeds maximum of {MAX_AST_NODES}")
    return count


def parse_math_expression(
    text: str,
    allowed_variables: set[str] | None = None,
    verify_type: VerificationType | None = None,
    real: bool = True,
) -> ParsedExpression:
    """Safely parse a mathematical expression using SymPy.

    This function uses restricted parsing with no eval/exec. It validates
    against malicious patterns, AST depth, node count, and exponent bounds.

    Args:
        text: Mathematical expression as string
        allowed_variables: Set of allowed variable names (None = any single-letter vars)
        verify_type: Type of verification for context-specific parsing
        real: Whether to treat variables as real (True) or complex (False)

    Returns:
        ParsedExpression with SymPy expression and metadata

    Raises:
        SecurityError: If malicious input detected
        ParseError: If parsing fails or limits exceeded
    """
    if not text or not text.strip():
        raise ParseError("Empty expression")

    if len(text) > MAX_INPUT_LENGTH:
        raise ParseError(f"Expression exceeds maximum length of {MAX_INPUT_LENGTH}")

    # Security check for malicious patterns
    check_malicious_input(text)

    # Parse with SymPy's safe parser
    try:
        # Define local dictionary with only safe symbols
        local_dict = {}
        if allowed_variables:
            from sympy import Symbol
            for var in allowed_variables:
                local_dict[var] = Symbol(var, real=real)

        expr = parse_expr(
            text.strip(),
            transformations=SAFE_TRANSFORMATIONS,
            local_dict=local_dict if local_dict else None,
            evaluate=True,
        )
    except SympifyError as e:
        raise ParseError(f"Invalid mathematical expression: {str(e)}") from e
    except (ValueError, TypeError) as e:
        raise ParseError(f"Expression parsing failed: {str(e)}") from e
    except Exception as e:
        # Catch any other parsing errors (e.g., tokenize.TokenError)
        raise ParseError(f"Expression parsing failed: {str(e)}") from e

    # Validate expression tree depth and node count using SymPy's expression tree
    _validate_sympy_expr_depth(expr)
    _validate_sympy_expr_node_count(expr)

    # Check exponent bounds
    check_exponent_bounds(expr)

    # Extract variables from expression
    from sympy import Symbol
    variables = {str(s) for s in expr.free_symbols if isinstance(s, Symbol)}

    # Validate variables if allowed set provided
    if allowed_variables is not None:
        invalid_vars = variables - allowed_variables
        if invalid_vars:
            raise ParseError(f"Variables not allowed: {', '.join(sorted(invalid_vars))}")

    # Determine if expression is rational or constant
    is_rational = expr.is_rational
    is_constant = expr.is_constant()

    return ParsedExpression(
        sympy_expr=expr,
        original=text.strip(),
        variables=variables,
        is_rational=is_rational,
        is_constant=is_constant,
    )


def parse_equation(text: str, variable: str = "x", real: bool = True) -> tuple[Any, Any]:
    """Parse an equation string into (lhs, rhs) SymPy expressions.

    Args:
        text: Equation string (e.g., "x^2 = 9" or "x^2=9")
        variable: Variable name
        real: Whether to treat variable as real (True) or complex (False)

    Returns:
        Tuple of (lhs_expr, rhs_expr)

    Raises:
        ParseError: If not a valid equation
    """
    check_malicious_input(text)

    # Split on equals sign (handle spaces)
    parts = re.split(r"\s*=\s*", text.strip(), maxsplit=1)
    if len(parts) != 2:
        raise ParseError("Not a valid equation (missing '=')")

    lhs = parse_math_expression(parts[0], allowed_variables={variable}, real=real)
    rhs = parse_math_expression(parts[1], allowed_variables={variable}, real=real)

    return lhs.sympy_expr, rhs.sympy_expr


def parse_inequality(text: str, variable: str = "x") -> tuple[Any, str, Any]:
    """Parse an inequality string into (lhs, operator, rhs).

    Args:
        text: Inequality string (e.g., "x > 3" or "2x+1 <= 5")
        variable: Variable name

    Returns:
        Tuple of (lhs_expr, operator, rhs_expr)

    Raises:
        ParseError: If not a valid inequality
    """
    check_malicious_input(text)

    # Match inequality operators (ordered by length to match >= before >)
    inequality_ops = [">=", "<=", "!=", ">", "<"]
    op_pattern = "|".join(re.escape(op) for op in inequality_ops)
    match = re.search(rf"\s*({op_pattern})\s*", text.strip())

    if not match:
        raise ParseError("Not a valid inequality (missing operator)")

    op = match.group(1)
    lhs_text = text[: match.start()].strip()
    rhs_text = text[match.end() :].strip()

    if not lhs_text or not rhs_text:
        raise ParseError("Incomplete inequality")

    lhs = parse_math_expression(lhs_text, allowed_variables={variable})
    rhs = parse_math_expression(rhs_text, allowed_variables={variable})

    return lhs.sympy_expr, op, rhs.sympy_expr