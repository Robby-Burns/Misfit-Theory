"""Python SymPy Typed Math & Problem Verification Engine.

This package provides deterministic mathematical verification using SymPy
with typed problem definitions and no eval/exec usage.
"""

from .schemas import (
    VerificationType,
    VerificationStatus,
    ProblemInput,
    NumericEqualityInput,
    SymbolicEquivalenceInput,
    EquationSolutionSetInput,
    InequalityInput,
    PolynomialFactoringInput,
    UnitConversionInput,
    MultipleChoiceInput,
    OrderedStepsInput,
    VerificationInput,
    VerificationResult,
    BatchVerificationRequest,
    BatchVerificationResponse,
)
from .verify import VerificationEngine, verify, verify_batch, get_engine

__version__ = "0.1.0"

__all__ = [
    "VerificationType",
    "VerificationStatus",
    "ProblemInput",
    "NumericEqualityInput",
    "SymbolicEquivalenceInput",
    "EquationSolutionSetInput",
    "InequalityInput",
    "PolynomialFactoringInput",
    "UnitConversionInput",
    "MultipleChoiceInput",
    "OrderedStepsInput",
    "VerificationInput",
    "VerificationResult",
    "BatchVerificationRequest",
    "BatchVerificationResponse",
    "VerificationEngine",
    "verify",
    "verify_batch",
    "get_engine",
]