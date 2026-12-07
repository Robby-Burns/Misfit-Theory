"""Base schemas for typed math problem verification.

These schemas define the input/output contracts for the verification engine.
They are the Python equivalent of Zod schemas used in the TypeScript layer.
"""

from enum import Enum
from typing import Annotated, Any, Literal
from pydantic import BaseModel, Field, field_validator


class VerificationType(str, Enum):
    """Supported verification types for math problems."""

    NUMERIC_EQUALITY = "numeric_equality"
    SYMBOLIC_EQUIVALENCE = "symbolic_equivalence"
    EQUATION_SOLUTION_SET = "equation_solution_set"
    INEQUALITY = "inequality"
    POLYNOMIAL_FACTORING = "polynomial_factoring"
    UNIT_CONVERSION = "unit_conversion"
    MULTIPLE_CHOICE = "multiple_choice"
    ORDERED_STEPS = "ordered_steps"


class VerificationStatus(str, Enum):
    """Result status of verification."""

    VERIFIED_CORRECT = "verified_correct"
    VERIFIED_INCORRECT = "verified_incorrect"
    UNVERIFIED_MANUAL_REVIEW = "unverified_manual_review"
    VERIFICATION_UNAVAILABLE = "verification_unavailable"
    SYNTAX_ERROR = "syntax_error"


class ProblemInput(BaseModel):
    """Base input for any verification request."""

    problem_id: str = Field(..., description="Unique identifier for the problem")
    verification_type: VerificationType = Field(..., description="Type of verification to perform")
    student_answer: str = Field(..., description="Student's raw answer string")
    expected_answer: str | None = Field(None, description="Expected/canonical answer (if applicable)")
    metadata: dict[str, Any] = Field(default_factory=dict, description="Additional problem metadata")

    @field_validator("student_answer")
    @classmethod
    def validate_student_answer(cls, v: str) -> str:
        if not v or not v.strip():
            raise ValueError("Student answer cannot be empty")
        # Length cap to prevent DoS
        if len(v) > 2000:
            raise ValueError("Student answer exceeds maximum length of 2000 characters")
        return v.strip()

    @field_validator("expected_answer")
    @classmethod
    def validate_expected_answer(cls, v: str | None) -> str | None:
        if v is not None and len(v) > 2000:
            raise ValueError("Expected answer exceeds maximum length of 2000 characters")
        return v.strip() if v else None


class NumericEqualityInput(ProblemInput):
    """Input for numeric/rational equality verification (e.g., 3/4 == 0.75)."""

    verification_type: Literal[VerificationType.NUMERIC_EQUALITY] = VerificationType.NUMERIC_EQUALITY
    tolerance: float = Field(default=1e-10, ge=0, le=1e-3, description="Relative tolerance for float comparison")


class SymbolicEquivalenceInput(ProblemInput):
    """Input for symbolic expression equivalence (e.g., 2(x+3) == 2x+6)."""

    verification_type: Literal[VerificationType.SYMBOLIC_EQUIVALENCE] = VerificationType.SYMBOLIC_EQUIVALENCE
    variables: list[str] = Field(default_factory=list, description="Variable names in the expression")


class EquationSolutionSetInput(ProblemInput):
    """Input for multi-root equation solution sets (e.g., x^2=9 -> {-3, 3})."""

    verification_type: Literal[VerificationType.EQUATION_SOLUTION_SET] = VerificationType.EQUATION_SOLUTION_SET
    variable: str = Field(default="x", description="Variable to solve for")
    domain: Literal["real", "complex", "integer", "rational"] = Field(default="real", description="Solution domain")


class InequalityInput(ProblemInput):
    """Input for inequality verification (e.g., x > 3)."""

    verification_type: Literal[VerificationType.INEQUALITY] = VerificationType.INEQUALITY
    variable: str = Field(default="x", description="Variable in the inequality")


class PolynomialFactoringInput(ProblemInput):
    """Input for polynomial factoring verification (e.g., (x-3)(x+3))."""

    verification_type: Literal[VerificationType.POLYNOMIAL_FACTORING] = VerificationType.POLYNOMIAL_FACTORING
    variable: str = Field(default="x", description="Polynomial variable")
    variables: list[str] | None = Field(default=None, description="List of polynomial variables")
    expanded_form: str | None = Field(None, description="Expanded polynomial form for reference")


class UnitConversionInput(ProblemInput):
    """Input for unit/dimensional conversion verification (e.g., 3 ft == 36 in)."""

    verification_type: Literal[VerificationType.UNIT_CONVERSION] = VerificationType.UNIT_CONVERSION
    from_unit: str = Field(..., description="Source unit")
    to_unit: str = Field(..., description="Target unit")


class MultipleChoiceInput(ProblemInput):
    """Input for multiple-choice verification."""

    verification_type: Literal[VerificationType.MULTIPLE_CHOICE] = VerificationType.MULTIPLE_CHOICE
    choices: list[str] = Field(..., min_length=2, description="Available choices")
    correct_choice_index: int | None = Field(None, ge=0, description="Index of correct choice (0-based)")


class OrderedStepsInput(ProblemInput):
    """Input for ordered procedural steps verification."""

    verification_type: Literal[VerificationType.ORDERED_STEPS] = VerificationType.ORDERED_STEPS
    expected_steps: list[str] = Field(..., min_length=1, description="Expected step sequence")
    allow_partial_credit: bool = Field(default=False, description="Whether to allow partial credit")


# Union type for all verification inputs
VerificationInput = Annotated[
    NumericEqualityInput
    | SymbolicEquivalenceInput
    | EquationSolutionSetInput
    | InequalityInput
    | PolynomialFactoringInput
    | UnitConversionInput
    | MultipleChoiceInput
    | OrderedStepsInput,
    Field(discriminator="verification_type"),
]


class VerificationResult(BaseModel):
    """Result of a verification request."""

    problem_id: str
    verification_type: VerificationType
    status: VerificationStatus
    is_correct: bool | None = Field(None, description="True if correct, False if incorrect, None if unverified")
    canonical_form: str | None = Field(None, description="Canonical form of the student answer")
    expected_canonical: str | None = Field(None, description="Canonical form of the expected answer")
    feedback: str | None = Field(None, description="Structured feedback for the student")
    error_details: str | None = Field(None, description="Technical error details if any")
    latency_ms: float = Field(..., ge=0, description="Verification latency in milliseconds")


class BatchVerificationRequest(BaseModel):
    """Request for batch verification of multiple problems."""

    problems: list[VerificationInput] = Field(..., min_length=1, max_length=50)
    request_id: str | None = Field(None, description="Optional request identifier")


class BatchVerificationResponse(BaseModel):
    """Response for batch verification."""

    results: list[VerificationResult]
    request_id: str | None = None
    total_latency_ms: float = Field(..., ge=0)