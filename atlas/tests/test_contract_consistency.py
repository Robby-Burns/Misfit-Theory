"""Static consistency checks for the Atlas package.

Run from the package root with: python -B -m unittest discover -s tests -v
These tests check that the documents agree with each other. They do not run a
build; Atlas has no runtime of its own (roles run in coding-agent chats).
"""
from pathlib import Path
import re
import unittest

import yaml

ROOT = Path(__file__).resolve().parents[1]
READ = lambda p: (ROOT / p).read_text(encoding="utf-8")
ROLES = ["builder", "plan-reviewer", "ui-ux-designer", "checker", "evaluator",
         "resolver", "finalizer", "finalization-reviewer"]
JUDGES = ["plan-reviewer", "checker", "evaluator", "finalization-reviewer"]
TEXT_SUFFIXES = {".md", ".yaml", ".yml", ".txt"}


def text_files():
    return [p for p in ROOT.rglob("*") if p.is_file() and p.suffix.lower() in TEXT_SUFFIXES]


def workflow_files():
    """Files that describe how Atlas itself runs (excludes domain standards about agent harnesses)."""
    domain = {"agentic-architecture-standards.md", "non-coding-agent-harness-guide.md", "CHANGELOG.md"}
    return [p for p in text_files() if p.name not in domain and "fixtures" not in p.parts]


class Structure(unittest.TestCase):
    def test_no_orchestrator_folders_remain(self):
        for gone in ("harness", "directives", "profiles"):
            self.assertFalse((ROOT / gone).exists(), gone)

    def test_every_role_has_a_file_and_model_slot(self):
        models = yaml.safe_load(READ("models.yaml"))["roles"]
        for role in ROLES:
            with self.subTest(role=role):
                self.assertTrue((ROOT / f"roles/{role}.md").exists())
                self.assertIn(role.replace("-", "_"), models)
        self.assertEqual(sorted(p.stem for p in (ROOT / "roles").glob("*.md")), sorted(ROLES))

    def test_run_templates_exist_and_parse(self):
        for rel in ("templates/run/state.yaml", "templates/run/tooling.yaml", "models.yaml",
                    "tests/fixtures/resolution-evidence-gap.fixture.yaml"):
            with self.subTest(file=rel):
                self.assertIsInstance(yaml.safe_load(READ(rel)), dict)
        for rel in ("templates/run/decisions.md", "templates/run/open-questions.md",
                    "templates/run/evidence/log.md", "templates/handoff.template.md"):
            self.assertTrue((ROOT / rel).exists(), rel)

    def test_file_references_resolve(self):
        pattern = re.compile(r"(?:atlas/)?((?:workflow|roles|standards|templates)/[a-z0-9/._-]+\.(?:md|yaml))")
        for p in text_files():
            for ref in pattern.findall(p.read_text(encoding="utf-8")):
                with self.subTest(file=str(p.relative_to(ROOT)), ref=ref):
                    self.assertTrue((ROOT / ref).exists())


class RolesActInsteadOfWaiting(unittest.TestCase):
    def test_no_workflow_file_depends_on_a_harness(self):
        for p in workflow_files():
            with self.subTest(file=str(p.relative_to(ROOT))):
                self.assertNotRegex(p.read_text(encoding="utf-8").lower(), r"\bharness")

    def test_every_role_finishes_with_a_handoff(self):
        for role in ROLES:
            with self.subTest(role=role):
                text = READ(f"roles/{role}.md")
                self.assertIn("## Start", text)
                self.assertRegex(text, r"## (Finish|Do)")
                self.assertRegex(text, r"hand(s)? off|handoff")
                self.assertIn("state.yaml", text)

    def test_roles_commit_and_record_their_model(self):
        for role in ROLES:
            with self.subTest(role=role):
                text = READ(f"roles/{role}.md").lower()
                self.assertIn("commit", text)
                self.assertIn("model", text)

    def test_handoff_prompt_shape_is_defined_once_and_used_in_template(self):
        shape = "Do the whole job without asking me anything unless atlas/workflow/decisions-and-stops.md lists the situation as a stop."
        self.assertIn(shape, READ("workflow/handoff.md"))
        self.assertIn(shape, READ("templates/handoff.template.md"))
        self.assertIn("without asking me anything", READ("README-V4.md"))

    def test_routing_table_covers_every_result_that_hands_off(self):
        table = READ("workflow/handoff.md")
        for phrase in ("plan_review: ON", "Checker pass 1, `VERIFIED`", "Checker pass 2, `FAILED` or `UNVERIFIED`",
                       "phase gate `PASSED`", "phase gate `FAILED`", "`BUILDER_VALID`", "`CHECKER_VALID`",
                       "`SUBMITTED_FOR_VERIFICATION`", "`RESOLVED`", "`READY_TO_REVIEW`", "`PASS`", "Any listed stop"):
            with self.subTest(phrase=phrase):
                self.assertIn(phrase, table)


class DecisionsAndStops(unittest.TestCase):
    def test_stop_list_is_short_and_single_sourced(self):
        stops = READ("workflow/decisions-and-stops.md")
        numbered = re.findall(r"(?m)^(\d)\. \*\*", stops.split("## The stop list")[1].split("## Resuming")[0])
        self.assertEqual(numbered, ["1", "2", "3", "4", "5", "6"])
        self.assertIn("Nothing else is a stop.", stops)
        for p in workflow_files():
            if p.name == "decisions-and-stops.md":
                continue
            with self.subTest(file=str(p.relative_to(ROOT))):
                self.assertNotIn("## The stop list", p.read_text(encoding="utf-8"))

    def test_ambiguity_is_decided_and_logged_not_asked(self):
        stops = READ("workflow/decisions-and-stops.md")
        self.assertIn("decide and log", stops.lower())
        self.assertIn("atlas-run/decisions.md", stops)
        self.assertIn("**not** stops: ambiguity", stops)
        self.assertIn("Decide and log", READ("kernel.md"))

    def test_unrequested_scope_is_deferred_not_built(self):
        self.assertIn("DEFERRED", READ("workflow/decisions-and-stops.md"))
        self.assertIn("is not built", READ("kernel.md"))

    def test_applicability_has_no_blocking_unknown(self):
        contracts = READ("workflow/contracts.md")
        self.assertIn("**Applicability:** `APPLICABLE`, `NOT_APPLICABLE`", contracts)
        for rel in ("workflow/contracts.md", "standards/verification-lenses.md", "templates/run/tooling.yaml"):
            with self.subTest(file=rel):
                self.assertNotIn("UNKNOWN", READ(rel))

    def test_no_obsolete_status_words(self):
        for p in workflow_files():
            if "extended" in p.parts:  # specification templates describe the product, not Atlas states
                continue
            with self.subTest(file=str(p.relative_to(ROOT))):
                text = p.read_text(encoding="utf-8")
                for word in ("WORKFLOW_READY", "READY_FOR_DISPATCH", "DESIGN_PREFLIGHT", "human review"):
                    self.assertNotIn(word, text)


class Independence(unittest.TestCase):
    def test_judging_roles_check_they_are_a_different_model(self):
        for role in JUDGES:
            with self.subTest(role=role):
                text = READ(f"roles/{role}.md")
                self.assertIn("same model", text)
                self.assertIn("stop rule 4", text)
        self.assertIn("Wrong model", READ("workflow/decisions-and-stops.md"))
        self.assertIn("must differ from builder", READ("models.yaml"))

    def test_judges_rerun_instead_of_trusting_evidence(self):
        self.assertIn("## Rerun rule for judging roles", READ("workflow/evidence.md"))
        for role in ("checker", "evaluator", "finalization-reviewer"):
            with self.subTest(role=role):
                self.assertRegex(READ(f"roles/{role}.md").lower(), r"rerun")

    def test_one_chat_per_handoff(self):
        self.assertIn("One chat per handoff", READ("kernel.md"))


class EvidenceAndState(unittest.TestCase):
    def test_evidence_is_append_only_and_tied_to_commits(self):
        ev = READ("workflow/evidence.md")
        for phrase in ("never reused", "Never edit or delete", "git rev-parse HEAD", "`STALE`"):
            self.assertIn(phrase, ev)

    def test_state_file_is_index_and_handoffs_are_record(self):
        cf = READ("workflow/control-files.md")
        self.assertIn("`state.yaml` is the index; the handoff files are the record.", cf)
        self.assertIn("this is not a stop", cf)
        state = yaml.safe_load(READ("templates/run/state.yaml"))
        for key in ("position", "next_role", "next_handoff", "current", "settings", "models", "stop"):
            self.assertIn(key, state)
        self.assertEqual(state["settings"]["plan_review"], "ON")
        self.assertEqual(state["settings"]["pause_at_phase_gate"], "OFF")

    def test_positions_in_state_machine_match_contracts(self):
        contracts = READ("workflow/contracts.md")
        line = re.search(r"\*\*Workflow position\*\*.*", contracts).group(0)
        positions = re.findall(r"`([A-Z_0-9]+)`", line)
        sm = READ("workflow/state-machine.md")
        for pos in positions:
            with self.subTest(position=pos):
                self.assertIn(pos, sm)


class Loops(unittest.TestCase):
    def test_two_builder_passes_and_three_resolver_loops(self):
        sm = READ("workflow/state-machine.md")
        self.assertIn("there is no `BUILDING_3`", sm)
        self.assertIn("there is no loop 4", sm)
        for i in (1, 2, 3):
            self.assertIn(f"RESOLVER_LOOP_{i}", sm)
            self.assertIn(f"EVALUATOR_VERIFICATION_{i}", sm)
        self.assertNotIn("RESOLVER_LOOP_4", sm)

    def test_resolution_keeps_nr1_fresh_session_and_evaluator_side_gap(self):
        res = READ("workflow/resolution.md")
        ev = READ("roles/evaluator.md")
        for phrase in ("NR-1", "fresh session", "### Evaluator-side evidence gap", "never changes after it is written"):
            self.assertIn(phrase, res)
        self.assertIn("Evaluator-side", ev)
        self.assertIn("Evaluator-side evidence gap", READ("workflow/decisions-and-stops.md"))
        fx = yaml.safe_load(READ("tests/fixtures/resolution-evidence-gap.fixture.yaml"))
        self.assertEqual(fx["expected"]["gap_attribution"], "EVALUATOR_SIDE")
        self.assertFalse(fx["expected"]["next_resolver_loop_dispatched"])
        self.assertEqual(fx["expected"]["next_position"], "STOPPED")

    def test_checker_does_not_rereview_resolver_work(self):
        self.assertIn("the Checker does not re-review Resolver work", READ("workflow/state-machine.md"))

    def test_phase_gate_runs_in_checker_chat_and_second_failure_stops(self):
        gate = READ("workflow/phase-gate.md")
        self.assertIn("in the same chat", gate)
        self.assertIn("a second failure for the same phase is a stop", gate)

    def test_designer_runs_once_per_phase(self):
        self.assertIn("Once per phase", READ("workflow/design.md"))


class TestIntegrity(unittest.TestCase):
    def test_tests_are_never_weakened(self):
        self.assertIn("Deleting, skipping, or weakening a valid test to obtain a pass is never allowed.", READ("workflow/contracts.md"))
        for role in ("builder", "resolver"):
            with self.subTest(role=role):
                self.assertRegex(READ(f"roles/{role}.md"), r"[Nn]ever weaken, skip, or delete a valid test")


class Release(unittest.TestCase):
    def test_release_metadata(self):
        self.assertEqual(sorted(p.name for p in ROOT.glob("README*.md")), ["README-V4.md"])
        self.assertIn("Atlas Guides V4", READ("README-V4.md"))
        self.assertIn("## V4", READ("CHANGELOG.md"))
        self.assertIn("Atlas Guides V4", READ("VALIDATION-RESULTS.md"))
        self.assertEqual(ROOT.name, "Atlas-Guides-V4")

    def test_product_name_is_atlas_everywhere(self):
        old = re.compile("lux" + "code", re.I)
        for p in ROOT.rglob("*"):
            if p.is_file() and p.suffix != ".pyc":
                with self.subTest(file=str(p.relative_to(ROOT))):
                    self.assertIsNone(old.search(p.name))
                    self.assertIsNone(old.search(p.read_text(encoding="utf-8")))

    def test_no_editor_artifacts_or_control_characters(self):
        bad = re.compile(r"\[cite:\s*\d|&#x[0-9a-f]+;|\\[#*]{1,2}\S|[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]", re.I)
        for p in text_files():
            with self.subTest(file=str(p.relative_to(ROOT))):
                self.assertIsNone(bad.search(p.read_text(encoding="utf-8")))

    def test_no_compiled_artifacts_shipped(self):
        offenders = [str(p) for p in ROOT.rglob("*") if p.suffix == ".pyc" or p.name == "__pycache__"]
        self.assertEqual(offenders, [])

    def test_no_machine_paths_or_credentials(self):
        bad = re.compile(r"(/Users/|/home/[a-z]|C:\\\\Users|api[_-]?key\s*[:=]\s*['\"][A-Za-z0-9]{12,}|sk-[A-Za-z0-9]{20,})")
        for p in text_files():
            with self.subTest(file=str(p.relative_to(ROOT))):
                self.assertIsNone(bad.search(p.read_text(encoding="utf-8")))

    def test_compact_plan_review_points_to_extended_and_builder_owns_plan(self):
        compact = READ("templates/implementation-plan-review.template.md")
        self.assertIn("Quick-Audit Variant", compact)
        self.assertIn("Builder owns disposition and the final implementation plan", compact)
        self.assertIn("must stop before `# Builder Disposition`", READ("templates/extended/implementation-plan-review.extended.template.md"))


if __name__ == "__main__":
    unittest.main()
