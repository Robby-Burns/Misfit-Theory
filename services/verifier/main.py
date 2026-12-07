#!/usr/bin/env python3
"""Main entry point for the Python SymPy Verification Service.

This service can be called via subprocess from Node.js or run as a standalone
HTTP server. It accepts JSON input on stdin and outputs JSON results on stdout.

Usage:
    echo '{"problem_id": "1", "verification_type": "numeric_equality", "student_answer": "3/4", "expected_answer": "0.75"}' | python -m services.verifier.main
"""

import json
import sys
import logging
from typing import Any

from .schemas import (
    VerificationInput,
    VerificationResult,
    VerificationStatus,
    VerificationType,
    NumericEqualityInput,
    SymbolicEquivalenceInput,
    EquationSolutionSetInput,
    InequalityInput,
    PolynomialFactoringInput,
    UnitConversionInput,
    MultipleChoiceInput,
    OrderedStepsInput,
)
from .verify import VerificationEngine

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    stream=sys.stderr,
)
logger = logging.getLogger(__name__)

# Map verification types to input classes
INPUT_TYPE_MAP = {
    VerificationType.NUMERIC_EQUALITY: NumericEqualityInput,
    VerificationType.SYMBOLIC_EQUIVALENCE: SymbolicEquivalenceInput,
    VerificationType.EQUATION_SOLUTION_SET: EquationSolutionSetInput,
    VerificationType.INEQUALITY: InequalityInput,
    VerificationType.POLYNOMIAL_FACTORING: PolynomialFactoringInput,
    VerificationType.UNIT_CONVERSION: UnitConversionInput,
    VerificationType.MULTIPLE_CHOICE: MultipleChoiceInput,
    VerificationType.ORDERED_STEPS: OrderedStepsInput,
}


def create_verification_input(data: dict) -> VerificationInput:
    """Create the appropriate verification input based on verification_type."""
    vtype_str = data.get("verification_type")
    if not vtype_str:
        raise ValueError("Missing verification_type")
    
    try:
        vtype = VerificationType(vtype_str)
    except ValueError:
        raise ValueError(f"Unknown verification type: {vtype_str}")
    
    input_class = INPUT_TYPE_MAP.get(vtype)
    if not input_class:
        raise ValueError(f"No input class for verification type: {vtype}")
    
    return input_class(**data)


def main() -> int:
    """Main entry point for subprocess mode."""
    try:
        # Read JSON from stdin
        input_text = sys.stdin.read()
        if not input_text.strip():
            logger.error("No input received")
            return 1

        input_data = json.loads(input_text)

        # Handle batch or single request
        if isinstance(input_data, list):
            # Batch mode
            results = []
            engine = VerificationEngine()
            for item in input_data:
                try:
                    verification_input = create_verification_input(item)
                    result = engine.verify(verification_input)
                    results.append(result.model_dump(mode="json"))
                except Exception as e:
                    logger.exception(f"Failed to process item: {item}")
                    results.append(
                        VerificationResult(
                            problem_id=item.get("problem_id", "unknown"),
                            verification_type=item.get("verification_type", "unknown"),
                            status=VerificationStatus.VERIFICATION_UNAVAILABLE,
                            error_details=str(e),
                            latency_ms=0,
                        ).model_dump(mode="json")
                    )
            print(json.dumps(results))
        else:
            # Single verification mode
            try:
                verification_input = create_verification_input(input_data)
                engine = VerificationEngine()
                result = engine.verify(verification_input)
                print(json.dumps(result.model_dump(mode="json")))
            except Exception as e:
                logger.exception("Verification failed")
                error_result = VerificationResult(
                    problem_id=input_data.get("problem_id", "unknown"),
                    verification_type=input_data.get("verification_type", "unknown"),
                    status=VerificationStatus.VERIFICATION_UNAVAILABLE,
                    error_details=str(e),
                    latency_ms=0,
                )
                print(json.dumps(error_result.model_dump(mode="json")))
                return 1

        return 0

    except json.JSONDecodeError as e:
        logger.error(f"Invalid JSON input: {e}")
        error_result = VerificationResult(
            problem_id="unknown",
            verification_type=VerificationType.NUMERIC_EQUALITY,  # Use a valid default
            status=VerificationStatus.SYNTAX_ERROR,
            error_details=f"Invalid JSON: {e}",
            latency_ms=0,
        )
        print(json.dumps(error_result.model_dump(mode="json")))
        return 1
    except Exception as e:
        logger.exception("Unexpected error")
        error_result = VerificationResult(
            problem_id="unknown",
            verification_type=VerificationType.NUMERIC_EQUALITY,  # Use a valid default
            status=VerificationStatus.VERIFICATION_UNAVAILABLE,
            error_details=str(e),
            latency_ms=0,
        )
        print(json.dumps(error_result.model_dump(mode="json")))
        return 1


if __name__ == "__main__":
    sys.exit(main())