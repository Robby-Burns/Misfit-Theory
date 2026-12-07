"""Validator for ordered procedural steps verification."""

from difflib import SequenceMatcher
from ..schemas import VerificationStatus, VerificationType
from .base import BaseValidator


class OrderedStepsValidator(BaseValidator):
    """Validates ordered procedural steps."""

    verification_type = VerificationType.ORDERED_STEPS.value

    def verify(
        self,
        student_answer: str,
        expected_answer: str,
        problem_id: str = "",
        expected_steps: list[str] | None = None,
        allow_partial_credit: bool = False,
        **kwargs,
    ) -> "VerificationResult":
        from ..schemas import VerificationResult

        start = self._time_start()

        if expected_steps is None:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.VERIFICATION_UNAVAILABLE,
                is_correct=None,
                canonical_form=student_answer,
                expected_canonical=expected_answer,
                error_details="Missing expected_steps",
                latency_ms=self._time_elapsed(start),
            )

        try:
            # Parse student steps (split by newlines, semicolons, or numbers)
            student_steps = self._parse_steps(student_answer)

            # Normalize both step lists
            student_normalized = [self._normalize_step(s) for s in student_steps]
            expected_normalized = [self._normalize_step(s) for s in expected_steps]

            # Check exact match
            is_exact_match = student_normalized == expected_normalized

            if is_exact_match:
                is_correct = True
                status = VerificationStatus.VERIFIED_CORRECT
                feedback = None
            elif allow_partial_credit:
                # Calculate similarity
                similarity = self._calculate_similarity(student_normalized, expected_normalized)
                # Consider correct if > 80% similar
                is_correct = similarity > 0.8
                status = VerificationStatus.VERIFIED_CORRECT if is_correct else VerificationStatus.VERIFIED_INCORRECT
                if not is_correct:
                    feedback = f"Steps don't match expected sequence (similarity: {similarity:.0%})"
                else:
                    feedback = "Partially correct sequence"
            else:
                is_correct = False
                status = VerificationStatus.VERIFIED_INCORRECT
                feedback = f"Incorrect step sequence. Expected: {' -> '.join(expected_steps)}"

            canonical = " -> ".join(student_steps)
            expected_canonical = " -> ".join(expected_steps)

        except Exception as e:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.VERIFICATION_UNAVAILABLE,
                is_correct=None,
                canonical_form=student_answer,
                expected_canonical=expected_answer,
                error_details=f"Verification error: {str(e)}",
                latency_ms=self._time_elapsed(start),
            )

        return self._create_result(
            problem_id=problem_id,
            status=status,
            is_correct=is_correct,
            canonical_form=canonical,
            expected_canonical=expected_canonical,
            feedback=feedback,
            latency_ms=self._time_elapsed(start),
        )

    def _parse_steps(self, text: str) -> list[str]:
        """Parse student answer into ordered steps."""
        text = text.strip()
        if not text:
            return []

        # Try splitting by newlines first
        lines = [line.strip() for line in text.split("\n") if line.strip()]
        if len(lines) > 1:
            # Remove leading numbers/bullets
            steps = []
            for line in lines:
                step = self._clean_step_line(line)
                if step:
                    steps.append(step)
            return steps

        # Try splitting by semicolons
        parts = [p.strip() for p in text.split(";") if p.strip()]
        if len(parts) > 1:
            steps = [self._clean_step_line(p) for p in parts]
            return [s for s in steps if s]

        # Try splitting by numbered steps (1. 2. 3. or 1) 2) 3))
        import re
        numbered = re.split(r"\d+[.)]\s*", text)
        numbered = [n.strip() for n in numbered if n.strip()]
        if len(numbered) > 1:
            return numbered

        # Single step
        return [text]

    def _clean_step_line(self, line: str) -> str:
        """Remove leading numbers, bullets, dashes from step line."""
        import re
        # Remove leading numbers (1., 2., 1), 2), etc.)
        line = re.sub(r"^\d+[.)]\s*", "", line)
        # Remove leading bullets/dashes
        line = re.sub(r"^[-*•]\s*", "", line)
        return line.strip()

    def _normalize_step(self, step: str) -> str:
        """Normalize a step for comparison."""
        import re
        # Lowercase, remove extra whitespace, remove punctuation at end
        normalized = step.lower().strip()
        normalized = re.sub(r"\s+", " ", normalized)
        normalized = re.sub(r"[.!?]+$", "", normalized)
        return normalized

    def _calculate_similarity(self, student_steps: list[str], expected_steps: list[str]) -> float:
        """Calculate sequence similarity using longest common subsequence."""
        if not expected_steps:
            return 1.0 if not student_steps else 0.0
        if not student_steps:
            return 0.0

        # Use SequenceMatcher for ratio
        matcher = SequenceMatcher(None, student_steps, expected_steps)
        return matcher.ratio()

    def _time_start(self):
        import time
        return time.perf_counter()

    def _time_elapsed(self, start):
        import time
        return (time.perf_counter() - start) * 1000