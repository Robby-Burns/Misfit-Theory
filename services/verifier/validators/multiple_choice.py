"""Validator for multiple-choice verification."""

from ..schemas import VerificationStatus, VerificationType
from .base import BaseValidator


class MultipleChoiceValidator(BaseValidator):
    """Validates multiple-choice answers."""

    verification_type = VerificationType.MULTIPLE_CHOICE.value

    def verify(
        self,
        student_answer: str,
        expected_answer: str,
        problem_id: str = "",
        choices: list[str] | None = None,
        correct_choice_index: int | None = None,
        **kwargs,
    ) -> "VerificationResult":
        from ..schemas import VerificationResult

        start = self._time_start()

        if choices is None:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.VERIFICATION_UNAVAILABLE,
                is_correct=None,
                canonical_form=student_answer,
                expected_canonical=expected_answer,
                error_details="Missing choices list",
                latency_ms=self._time_elapsed(start),
            )

        if correct_choice_index is None:
            return self._create_result(
                problem_id=problem_id,
                status=VerificationStatus.VERIFICATION_UNAVAILABLE,
                is_correct=None,
                canonical_form=student_answer,
                expected_canonical=expected_answer,
                error_details="Missing correct_choice_index",
                latency_ms=self._time_elapsed(start),
            )

        try:
            # Normalize student answer (strip, lower)
            student_normalized = student_answer.strip().lower()

            # Try to match student answer to a choice
            student_index = None

            # Try exact match first
            for i, choice in enumerate(choices):
                if student_normalized == choice.strip().lower():
                    student_index = i
                    break

            # Try numeric index (1-based or 0-based)
            if student_index is None:
                try:
                    idx = int(student_normalized)
                    # Handle both 1-based and 0-based input (1-based first for user-friendliness)
                    if 1 <= idx <= len(choices):
                        student_index = idx - 1
                    elif 0 <= idx < len(choices):
                        student_index = idx
                except ValueError:
                    pass

            # Try letter match (A, B, C, D...)
            if student_index is None and len(student_normalized) == 1:
                letter_idx = ord(student_normalized.upper()) - ord('A')
                if 0 <= letter_idx < len(choices):
                    student_index = letter_idx

            if student_index is None:
                return self._create_result(
                    problem_id=problem_id,
                    status=VerificationStatus.VERIFIED_INCORRECT,
                    is_correct=False,
                    canonical_form=student_answer,
                    expected_canonical=choices[correct_choice_index],
                    feedback=f"Invalid choice. Valid options: {', '.join(f'{i+1}. {c}' for i, c in enumerate(choices))}",
                    latency_ms=self._time_elapsed(start),
                )

            is_correct = student_index == correct_choice_index
            canonical = choices[student_index]
            expected_canonical = choices[correct_choice_index]

            status = VerificationStatus.VERIFIED_CORRECT if is_correct else VerificationStatus.VERIFIED_INCORRECT
            feedback = None if is_correct else f"Incorrect. Correct answer: {expected_canonical}"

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

    def _time_start(self):
        import time
        return time.perf_counter()

    def _time_elapsed(self, start):
        import time
        return (time.perf_counter() - start) * 1000