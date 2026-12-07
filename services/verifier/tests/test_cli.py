"""Tests for the CLI/main entry point."""

import json
import subprocess
import sys


def run_verifier(input_data: dict | list) -> tuple[int, dict | list, str]:
    """Run the verifier as a subprocess and return (exit_code, parsed_json, stderr)."""
    proc = subprocess.run(
        [sys.executable, "-m", "services.verifier.main"],
        input=json.dumps(input_data),
        text=True,
        capture_output=True,
        cwd="/workspace/projects/Misfit-Theory",
    )
    try:
        output = json.loads(proc.stdout) if proc.stdout.strip() else {}
    except json.JSONDecodeError:
        output = {"_raw": proc.stdout}
    return proc.returncode, output, proc.stderr


class TestMainCLI:
    """Tests for the main CLI entry point."""

    def test_single_numeric_verification(self):
        """Test single numeric verification via CLI."""
        input_data = {
            "problem_id": "cli-1",
            "verification_type": "numeric_equality",
            "student_answer": "3/4",
            "expected_answer": "0.75",
        }
        exit_code, output, stderr = run_verifier(input_data)
        assert exit_code == 0
        assert output["is_correct"] is True
        assert output["status"] == "verified_correct"
        assert output["problem_id"] == "cli-1"

    def test_single_symbolic_verification(self):
        """Test single symbolic verification via CLI."""
        input_data = {
            "problem_id": "cli-2",
            "verification_type": "symbolic_equivalence",
            "student_answer": "2(x+3)",
            "expected_answer": "2x+6",
            "metadata": {"variables": ["x"]},
        }
        exit_code, output, stderr = run_verifier(input_data)
        assert exit_code == 0
        assert output["is_correct"] is True
        assert output["status"] == "verified_correct"

    def test_batch_verification(self):
        """Test batch verification via CLI."""
        input_data = [
            {
                "problem_id": "batch-1",
                "verification_type": "numeric_equality",
                "student_answer": "1+1",
                "expected_answer": "2",
            },
            {
                "problem_id": "batch-2",
                "verification_type": "numeric_equality",
                "student_answer": "2+2",
                "expected_answer": "5",
            },
        ]
        exit_code, output, stderr = run_verifier(input_data)
        assert exit_code == 0
        assert isinstance(output, list)
        assert len(output) == 2
        assert output[0]["is_correct"] is True
        assert output[1]["is_correct"] is False

    def test_invalid_json_input(self):
        """Test invalid JSON input."""
        proc = subprocess.run(
            [sys.executable, "-m", "services.verifier.main"],
            input="not valid json",
            text=True,
            capture_output=True,
            cwd="/workspace/projects/Misfit-Theory",
        )
        assert proc.returncode == 1
        # Should output error result
        output = json.loads(proc.stdout)
        assert output["status"] == "syntax_error"

    def test_empty_input(self):
        """Test empty input."""
        proc = subprocess.run(
            [sys.executable, "-m", "services.verifier.main"],
            input="",
            text=True,
            capture_output=True,
            cwd="/workspace/projects/Misfit-Theory",
        )
        assert proc.returncode == 1

    def test_malicious_input_rejected(self):
        """Test malicious input is rejected via CLI."""
        input_data = {
            "problem_id": "cli-malicious",
            "verification_type": "numeric_equality",
            "student_answer": "__import__('os')",
            "expected_answer": "0",
        }
        exit_code, output, stderr = run_verifier(input_data)
        assert exit_code == 0  # Returns result, doesn't crash
        assert output["status"] == "syntax_error"
        assert output["is_correct"] is False

    def test_equation_solution_set(self):
        """Test equation solution set via CLI."""
        input_data = {
            "problem_id": "cli-eq",
            "verification_type": "equation_solution_set",
            "student_answer": "{-3, 3}",
            "expected_answer": "x^2=9",
            "metadata": {"variable": "x", "domain": "real"},
        }
        exit_code, output, stderr = run_verifier(input_data)
        assert exit_code == 0
        assert output["is_correct"] is True

    def test_unit_conversion(self):
        """Test unit conversion via CLI."""
        input_data = {
            "problem_id": "cli-units",
            "verification_type": "unit_conversion",
            "student_answer": "3",
            "expected_answer": "36",
            "from_unit": "ft",
            "to_unit": "in",
        }
        exit_code, output, stderr = run_verifier(input_data)
        assert exit_code == 0
        assert output["is_correct"] is True