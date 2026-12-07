"""Tests for ordered steps validator."""

import pytest

from services.verifier.validators.ordered_steps import OrderedStepsValidator


class TestOrderedStepsValidator:
    """Tests for ordered procedural steps verification."""

    @pytest.fixture
    def validator(self):
        return OrderedStepsValidator()

    def test_exact_match_newlines(self, validator):
        """Test exact match with newline-separated steps."""
        expected = ["Step 1: Add 2 and 3", "Step 2: Multiply by 4", "Step 3: Result is 20"]
        student = "Step 1: Add 2 and 3\nStep 2: Multiply by 4\nStep 3: Result is 20"
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is True

    def test_exact_match_semicolons(self, validator):
        """Test exact match with semicolon-separated steps."""
        expected = ["Add 2 and 3", "Multiply by 4", "Result is 20"]
        student = "Add 2 and 3; Multiply by 4; Result is 20"
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is True

    def test_numbered_steps(self, validator):
        """Test numbered steps (1. 2. 3.)."""
        expected = ["First add 2 and 3", "Then multiply by 4", "Final result 20"]
        student = "1. First add 2 and 3\n2. Then multiply by 4\n3. Final result 20"
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is True

    def test_numbered_with_parentheses(self, validator):
        """Test numbered steps with parentheses (1) 2) 3))."""
        expected = ["First add 2 and 3", "Then multiply by 4", "Final result 20"]
        student = "1) First add 2 and 3\n2) Then multiply by 4\n3) Final result 20"
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is True

    def test_bulleted_steps(self, validator):
        """Test bulleted steps."""
        expected = ["Add 2 and 3", "Multiply by 4", "Result is 20"]
        student = "- Add 2 and 3\n- Multiply by 4\n- Result is 20"
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is True

    def test_case_insensitive(self, validator):
        """Test case insensitive comparison."""
        expected = ["Add 2 and 3", "Multiply by 4"]
        student = "add 2 and 3\nmultiply by 4"
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is True

    def test_extra_whitespace_ignored(self, validator):
        """Test extra whitespace is ignored."""
        expected = ["Add 2 and 3", "Multiply by 4"]
        student = "  Add 2 and 3  \n  Multiply by 4  "
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is True

    def test_punctuation_ignored(self, validator):
        """Test trailing punctuation is ignored."""
        expected = ["Add 2 and 3", "Multiply by 4"]
        student = "Add 2 and 3.\nMultiply by 4!"
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is True

    def test_missing_step(self, validator):
        """Test missing step."""
        expected = ["Step 1", "Step 2", "Step 3"]
        student = "Step 1\nStep 3"
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is False

    def test_extra_step(self, validator):
        """Test extra step."""
        expected = ["Step 1", "Step 2"]
        student = "Step 1\nStep 2\nStep 3"
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is False

    def test_wrong_order(self, validator):
        """Test wrong step order."""
        expected = ["Step 1", "Step 2", "Step 3"]
        student = "Step 3\nStep 1\nStep 2"
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is False

    def test_partial_credit_enabled(self, validator):
        """Test partial credit when enabled."""
        expected = ["Step 1", "Step 2", "Step 3", "Step 4"]
        student = "Step 1\nStep 2\nStep 3"  # Missing last step
        result = validator.verify(
            student, "", problem_id="test-1", expected_steps=expected, allow_partial_credit=True
        )
        # SequenceMatcher gives ~85.7% similarity (3 matching out of 4 with alignment)
        # which is > 80% threshold, so it's considered correct
        assert result.is_correct is True
        assert result.feedback is not None
        assert "partially" in result.feedback.lower()

    def test_partial_credit_high_similarity(self, validator):
        """Test partial credit with high similarity."""
        expected = ["Step 1", "Step 2", "Step 3"]
        student = "Step 1\nStep 2"  # 2/3 = 67%, still below 80%
        result = validator.verify(
            student, "", problem_id="test-1", expected_steps=expected, allow_partial_credit=True
        )
        assert result.is_correct is False

    def test_partial_credit_very_close(self, validator):
        """Test partial credit with very close match."""
        expected = ["Step 1", "Step 2", "Step 3", "Step 4", "Step 5"]
        student = "Step 1\nStep 2\nStep 3\nStep 4"  # 4/5 = 80%, at threshold
        result = validator.verify(
            student, "", problem_id="test-1", expected_steps=expected, allow_partial_credit=True
        )
        assert result.is_correct is True
        assert result.feedback is not None
        assert "partially" in result.feedback.lower()

    def test_empty_student_answer(self, validator):
        """Test empty student answer."""
        expected = ["Step 1"]
        student = ""
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is False

    def test_missing_expected_steps(self, validator):
        """Test missing expected_steps parameter."""
        result = validator.verify("Step 1", "", problem_id="test-1")
        assert result.status.value == "verification_unavailable"

    def test_single_step(self, validator):
        """Test single step."""
        expected = ["Add 2 and 3 to get 5"]
        student = "Add 2 and 3 to get 5"
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is True

    def test_complex_steps(self, validator):
        """Test complex mathematical steps."""
        expected = [
            "Factor the quadratic: x^2 - 5x + 6 = (x-2)(x-3)",
            "Set each factor to zero: x-2=0 or x-3=0",
            "Solve: x=2 or x=3",
        ]
        student = "Factor the quadratic: x^2 - 5x + 6 = (x-2)(x-3)\nSet each factor to zero: x-2=0 or x-3=0\nSolve: x=2 or x=3"
        result = validator.verify(student, "", problem_id="test-1", expected_steps=expected)
        assert result.is_correct is True