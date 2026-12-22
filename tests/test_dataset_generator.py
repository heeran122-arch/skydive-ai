import shutil
import subprocess
from collections import defaultdict

import pytest

from data.generate_coding_dataset import generate_records


def sections(text: str) -> tuple[str, str]:
    solution = text.split("[REFERENCE SOLUTION]\n", 1)[1].split("\n[TESTS]\n", 1)[0]
    tests = text.split("\n[TESTS]\n", 1)[1].split("[END EXAMPLE]", 1)[0]
    return solution, tests


def test_generator_emits_expected_language_counts():
    rows = generate_records()
    counts = {
        language: sum(row["language"] == language for row in rows)
        for language in ("Python", "JavaScript", "Java")
    }
    assert len(rows) == 3000
    assert counts == {"Python": 1000, "JavaScript": 1000, "Java": 1000}


def test_python_reference_solutions_pass_all_generated_checks():
    rows = generate_records()
    count = 0
    for row in rows:
        if row["language"] != "Python":
            continue
        solution, checks = sections(row["text"])
        exec(compile(solution + "\n" + checks, f"<{row['topic']}-{row['variant']}>", "exec"), {})
        count += 1
    assert count == 1000


def test_javascript_reference_solutions_pass_all_generated_checks(tmp_path):
    node = shutil.which("node")
    if node is None:
        pytest.skip("Node.js is not installed.")
    rows = generate_records()
    scripts = []
    for row in rows:
        if row["language"] != "JavaScript":
            continue
        solution, checks = sections(row["text"])
        scripts.append("(() => {\n" + solution + "\n" + checks + "\n})();")
    script = tmp_path / "dataset-checks.js"
    script.write_text("\n".join(scripts), encoding="utf-8")
    result = subprocess.run([node, str(script)], capture_output=True, text=True, timeout=60)
    assert result.returncode == 0, result.stderr or result.stdout
    assert len(scripts) == 1000


def test_java_reference_solutions_pass_all_generated_checks(tmp_path):
    javac = shutil.which("javac")
    java = shutil.which("java")
    if javac is None or java is None:
        pytest.skip("A Java compiler/runtime is not installed.")
    rows = [row for row in generate_records() if row["language"] == "Java"]
    grouped = defaultdict(list)
    for row in rows:
        grouped[row["topic"]].append(row)

    executed = 0
    for topic, group in grouped.items():
        solution, _ = sections(group[0]["text"])
        check_lines = []
        for row in group:
            _, harness = sections(row["text"])
            check_lines.extend(
                line.strip() for line in harness.splitlines()
                if line.strip().startswith("check(")
            )
        source = (
            solution + "\n"
            + "class SolutionTest {\n"
            + "  private static void check(boolean condition) { "
              "if (!condition) throw new AssertionError(\"Reference test failed\"); }\n"
            + "  public static void main(String[] args) {\n"
            + "\n".join("    " + line for line in check_lines)
            + "\n  }\n}\n"
        )
        folder = tmp_path / topic
        folder.mkdir()
        java_file = folder / "DatasetCase.java"
        java_file.write_text(source, encoding="utf-8")
        compiled = subprocess.run(
            [javac, str(java_file)], capture_output=True, text=True, timeout=30
        )
        assert compiled.returncode == 0, f"{topic} compile failed:\n{compiled.stderr}"
        result = subprocess.run(
            [java, "-cp", str(folder), "SolutionTest"],
            capture_output=True, text=True, timeout=30,
        )
        assert result.returncode == 0, f"{topic} checks failed:\n{result.stderr}"
        executed += len(group)
    assert executed == 1000


def test_reverse_string_variations_use_reversed_digit_order():
    rows = generate_records()
    for language in ("Python", "JavaScript", "Java"):
        for variant in (1, 10, 11, 100):
            row = next(
                item for item in rows
                if item["language"] == language
                and item["topic"] == "reverse"
                and item["variant"] == variant
            )
            expected = f"{variant - 1}"[::-1] + "elpmas"
            assert expected in row["text"]
