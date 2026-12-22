"""Create deterministic topic-held-out train/validation/test JSONL splits."""
from __future__ import annotations
import argparse
import json
from collections import defaultdict
from pathlib import Path

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=Path("data/coding_dataset_v2.jsonl"))
    parser.add_argument("--output-dir", type=Path, default=Path("data/splits"))
    args = parser.parse_args()
    grouped: dict[str, dict[str, list[dict]]] = defaultdict(lambda: defaultdict(list))
    with args.input.open(encoding="utf-8") as source:
        for number, line in enumerate(source, 1):
            if not line.strip():
                continue
            try:
                row = json.loads(line)
            except json.JSONDecodeError as exc:
                raise SystemExit(f"Invalid JSON on line {number}: {exc}") from exc
            if not isinstance(row, dict) or not isinstance(row.get("text"), str):
                raise SystemExit(f"Line {number} is missing text.")
            language, topic = row.get("language"), row.get("topic")
            if language not in {"Python", "JavaScript", "Java"} or not isinstance(topic, str):
                raise SystemExit(f"Line {number} has an unsupported language or missing topic.")
            grouped[language][topic].append(row)

    splits = {"train": [], "validation": [], "test": []}
    summary = {}
    for language in sorted(grouped):
        topics = sorted(grouped[language])
        if len(topics) < 3:
            raise SystemExit(f"{language} needs at least three distinct topics.")
        # Hold out complete topics so variants of the same template do not leak across splits.
        test_topic, validation_topic = topics[-1], topics[-2]
        for topic in topics:
            target = "test" if topic == test_topic else "validation" if topic == validation_topic else "train"
            splits[target].extend(grouped[language][topic])
        summary[language] = {
            "train_topics": len(topics) - 2,
            "validation_topic": validation_topic,
            "test_topic": test_topic,
        }

    args.output_dir.mkdir(parents=True, exist_ok=True)
    for name, rows in splits.items():
        path = args.output_dir / f"{name}.jsonl"
        with path.open("w", encoding="utf-8") as output:
            for row in rows:
                output.write(json.dumps(row, ensure_ascii=False) + "\n")
    print(json.dumps({
        "rows": {name: len(rows) for name, rows in splits.items()},
        "topic_holdout": summary,
        "output_dir": str(args.output_dir),
    }, indent=2))

if __name__ == "__main__":
    main()
