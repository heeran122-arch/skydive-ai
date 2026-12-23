"""Validate Skydive's structured coding curriculum JSONL dataset."""
from __future__ import annotations

import argparse
import json
from collections import Counter
from pathlib import Path

SUPPORTED_LANGUAGES = {"Python", "JavaScript", "Java"}
REQUIRED_FIELDS = {"text", "language", "topic", "variant", "synthetic_template"}
REQUIRED_MARKERS = ("[TASK]", "[REFERENCE SOLUTION]", "[TESTS]", "[END EXAMPLE]")


def validate_dataset(path: Path, expected_per_language: int = 1500) -> dict[str, int]:
    if expected_per_language < 1:
        raise ValueError("Expected records per language must be positive.")
    if not path.is_file():
        raise ValueError(f"Dataset file does not exist: {path}")

    counts: Counter[str] = Counter()
    topics: set[tuple[str, str]] = set()
    total = 0

    with path.open(encoding="utf-8") as stream:
        for line_number, line in enumerate(stream, 1):
            if not line.strip():
                continue
            try:
                record = json.loads(line)
            except json.JSONDecodeError as exc:
                raise ValueError(f"Invalid JSON on line {line_number}: {exc}") from exc
            if not isinstance(record, dict):
                raise ValueError(f"Line {line_number} must contain a JSON object.")

            missing = REQUIRED_FIELDS - record.keys()
            if missing:
                raise ValueError(
                    f"Line {line_number} is missing fields: {sorted(missing)}"
                )

            language = record["language"]
            if language not in SUPPORTED_LANGUAGES:
                raise ValueError(
                    f"Unsupported language on line {line_number}: {language!r}"
                )
            text = record["text"]
            if not isinstance(text, str) or not text.strip():
                raise ValueError(f"Line {line_number} has empty text.")
            absent = [marker for marker in REQUIRED_MARKERS if marker not in text]
            if absent:
                raise ValueError(
                    f"Line {line_number} is missing text markers: {absent}"
                )
            topic = record["topic"]
            if not isinstance(topic, str) or not topic.strip():
                raise ValueError(f"Line {line_number} has an empty topic.")
            variant = record["variant"]
            if isinstance(variant, bool) or not isinstance(variant, int) or variant < 1:
                raise ValueError(f"Line {line_number} has an invalid variant.")
            if not isinstance(record["synthetic_template"], bool):
                raise ValueError(
                    f"Line {line_number} has an invalid synthetic_template flag."
                )

            counts[language] += 1
            topics.add((language, topic))
            total += 1

    expected = {language: expected_per_language for language in SUPPORTED_LANGUAGES}
    actual = {language: counts[language] for language in sorted(SUPPORTED_LANGUAGES)}
    if actual != {language: expected_per_language for language in sorted(SUPPORTED_LANGUAGES)}:
        raise ValueError(f"Unexpected language counts: {actual}; expected {expected}")
    if total != expected_per_language * len(SUPPORTED_LANGUAGES):
        raise ValueError(f"Unexpected total record count: {total}")
    print(f"Validated {total} records across {len(topics)} language/topic groups.")
    return actual


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=Path("data/coding_dataset_v2.jsonl"))
    parser.add_argument("--expected-per-language", type=int, default=1500)
    args = parser.parse_args()
    try:
        counts = validate_dataset(args.input, args.expected_per_language)
    except ValueError as exc:
        parser.error(str(exc))
    print(json.dumps(counts, indent=2))


if __name__ == "__main__":
    main()
