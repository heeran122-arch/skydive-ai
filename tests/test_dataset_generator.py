from data.generate_coding_dataset import generate_records


def section(text: str, start: str, end: str) -> str:
    return text.split(start, 1)[1].split(end, 1)[0]


def test_generator_emits_expected_language_counts():
    rows = generate_records()
    counts = {language: sum(row["language"] == language for row in rows)
              for language in ("Python", "JavaScript", "Java")}
    assert len(rows) == 3000
    assert counts == {"Python": 1000, "JavaScript": 1000, "Java": 1000}


def test_javascript_reference_tests_throw_on_failed_checks():
    row = next(row for row in generate_records() if row["language"] == "JavaScript")
    tests = section(row["text"], "[TESTS]\n", "[END EXAMPLE]")
    assert 'require("node:assert/strict")' in tests
    assert "assert.ok(" in tests
    assert "console.assert(" not in tests


def test_java_reference_tests_have_a_runnable_checking_entry_point():
    row = next(row for row in generate_records() if row["language"] == "Java")
    tests = section(row["text"], "[TESTS]\n", "[END EXAMPLE]")
    assert "public static void main(String[] args)" in tests
    assert "Solution.solve(" in tests
    assert "throw new AssertionError" in tests
    assert "assert " not in tests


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
