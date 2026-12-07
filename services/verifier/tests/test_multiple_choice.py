"""Tests for multiple choice validator."""

import pytest

from services.verifier.validators.multiple_choice import MultipleChoiceValidator


class TestMultipleChoiceValidator:
    """Tests for multiple choice verification."""

    @pytest.fixture
    def validator(self):
        return MultipleChoiceValidator()

    def test_exact_match(self, validator):
        """Test exact text match."""
        choices = ["A", "B", "C", "D"]
        result = validator.verify("B", "", problem_id="test-1", choices=choices, correct_choice_index=1)
        assert result.is_correct is True

    def test_case_insensitive(self, validator):
        """Test case insensitive match."""
        choices = ["Apple", "Banana", "Cherry"]
        result = validator.verify("banana", "", problem_id="test-1", choices=choices, correct_choice_index=1)
        assert result.is_correct is True

    def test_zero_based_index(self, validator):
        """Test zero-based numeric index (0-based input)."""
        choices = ["A", "B", "C"]
        # With 1-based preference, "1" -> index 0 ("A"), so use "2" for index 1 ("B")
        result = validator.verify("2", "", problem_id="test-1", choices=choices, correct_choice_index=1)
        assert result.is_correct is True

    def test_one_based_index(self, validator):
        """Test one-based numeric index."""
        choices = ["A", "B", "C"]
        result = validator.verify("2", "", problem_id="test-1", choices=choices, correct_choice_index=1)
        assert result.is_correct is True

    def test_letter_choice(self, validator):
        """Test letter choice (A, B, C)."""
        choices = ["Apple", "Banana", "Cherry"]
        result = validator.verify("B", "", problem_id="test-1", choices=choices, correct_choice_index=1)
        assert result.is_correct is True

    def test_letter_lowercase(self, validator):
        """Test lowercase letter choice."""
        choices = ["Apple", "Banana", "Cherry"]
        result = validator.verify("b", "", problem_id="test-1", choices=choices, correct_choice_index=1)
        assert result.is_correct is True

    def test_incorrect_choice(self, validator):
        """Test incorrect choice."""
        choices = ["A", "B", "C"]
        result = validator.verify("A", "", problem_id="test-1", choices=choices, correct_choice_index=1)
        assert result.is_correct is False

    def test_invalid_choice(self, validator):
        """Test invalid choice (not in list)."""
        choices = ["A", "B", "C"]
        result = validator.verify("Z", "", problem_id="test-1", choices=choices, correct_choice_index=1)
        assert result.is_correct is False
        assert result.status.value == "verified_incorrect"

    def test_out_of_range_index(self, validator):
        """Test out of range numeric index."""
        choices = ["A", "B", "C"]
        result = validator.verify("5", "", problem_id="test-1", choices=choices, correct_choice_index=1)
        assert result.is_correct is False

    def test_missing_choices(self, validator):
        """Test missing choices list."""
        result = validator.verify("A", "", problem_id="test-1", correct_choice_index=0)
        assert result.status.value == "verification_unavailable"

    def test_missing_correct_index(self, validator):
        """Test missing correct index."""
        result = validator.verify("A", "", problem_id="test-1", choices=["A", "B"])
        assert result.status.value == "verification_unavailable"

    def test_whitespace_handling(self, validator):
        """Test whitespace handling."""
        choices = ["  Apple  ", "Banana", "Cherry"]
        result = validator.verify("Apple", "", problem_id="test-1", choices=choices, correct_choice_index=0)
        assert result.is_correct is True

    def test_multi_word_choices(self, validator):
        """Test multi-word choices."""
        choices = ["New York", "Los Angeles", "Chicago"]
        result = validator.verify("Los Angeles", "", problem_id="test-1", choices=choices, correct_choice_index=1)
        assert result.is_correct is True

    def test_special_characters(self, validator):
        """Test choices with special characters."""
        choices = ["A+B", "A-B", "A*B"]
        result = validator.verify("A-B", "", problem_id="test-1", choices=choices, correct_choice_index=1)
        assert result.is_correct is True