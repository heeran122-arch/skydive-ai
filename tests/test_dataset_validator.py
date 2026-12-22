import json
from pathlib import Path

import pytest

from tools.validate_dataset import validate_dataset


def record(language="Python", topic="lists", text=None, variant=1):
    return {
        "text": text or (
            "[TASK]\nDo a task.\n[REFERENCE SOLUTION]\npass\n"
            "[TESTS]\nassert True\n[END EXAMPLE]"
        ),
        "language": language,
        "topic": topic,
        "variant": variant,
        "synthetic_template": True,
    }


def write_dataset(path: Path, records: list[dict]) -> None:
    path.write_text(
        "".join(json.dumps(item) + "\n" for item in records),
        encoding="utf-8",
    )


def test_validates_exact_language_counts_and_topics(tmp_path):
    rows = [
        record(language=language, topic=f"topic-{index}")
        for language in ("Python", "JavaScript", "Java")
        for index in range(2)
    ]
    path = tmp_path / "dataset.jsonl"
    write_dataset(path, rows)

    counts = validate_dataset(path, expected_per_language=2)

    assert counts == {"Java": 2, "JavaScript": 2, "Python": 2}


def test_rejects_missing_required_text_marker(tmp_path):
    item = record(text="[TASK]\nmissing other sections")
    path = tmp_path / "dataset.jsonl"
    write_dataset(path, [item])

    with pytest.raises(ValueError, match="missing text markers"):
        validate_dataset(path, expected_per_language=1)


def test_rejects_unsupported_language(tmp_path):
    path = tmp_path / "dataset.jsonl"
    write_dataset(path, [record(language="Ruby")])

    with pytest.raises(ValueError, match="Unsupported language"):
        validate_dataset(path, expected_per_language=1)


def test_rejects_boolean_variant(tmp_path):
    item = record()
    item["variant"] = True
    path = tmp_path / "dataset.jsonl"
    write_dataset(path, [item])

    with pytest.raises(ValueError, match="invalid variant"):
        validate_dataset(path, expected_per_language=1)


def test_rejects_malformed_json(tmp_path):
    path = tmp_path / "dataset.jsonl"
    path.write_text("{not json}\n", encoding="utf-8")

    with pytest.raises(ValueError, match="Invalid JSON"):
        validate_dataset(path, expected_per_language=1)


def test_rejects_incorrect_language_counts(tmp_path):
    path = tmp_path / "dataset.jsonl"
    write_dataset(path, [record(language="Python")])

    with pytest.raises(ValueError, match="Unexpected language counts"):
        validate_dataset(path, expected_per_language=2)
