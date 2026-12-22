"""Create domain-held-out train/validation/test splits for the design curriculum."""
from __future__ import annotations
import argparse
import json
from collections import defaultdict
from pathlib import Path

def split_design_records(rows: list[dict]) -> tuple[dict[str, list[dict]], dict]:
    grouped: dict[str, list[dict]] = defaultdict(list)
    for number, row in enumerate(rows, 1):
        if not isinstance(row, dict) or not isinstance(row.get("text"), str) or not row["text"].strip():
            raise ValueError(f"Record {number} needs non-empty text.")
        domain = row.get("domain")
        if not isinstance(domain, str) or not domain.strip():
            raise ValueError(f"Record {number} needs a design domain.")
        if row.get("synthetic_template") is not True:
            raise ValueError(f"Record {number} must identify synthetic template data.")
        grouped[domain].append(row)
    domains = sorted(grouped)
    if len(domains) < 3:
        raise ValueError("At least three distinct design domains are required.")
    validation_domain, test_domain = domains[-2], domains[-1]
    splits = {"train": [], "validation": [], "test": []}
    for domain in domains:
        target = "test" if domain == test_domain else "validation" if domain == validation_domain else "train"
        splits[target].extend(grouped[domain])
    return splits, {
        "train_domains": domains[:-2],
        "validation_domain": validation_domain,
        "test_domain": test_domain,
    }

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input", type=Path, default=Path("data/design_curriculum.jsonl"))
    parser.add_argument("--output-dir", type=Path, default=Path("data/design_splits"))
    args = parser.parse_args()
    rows = []
    with args.input.open(encoding="utf-8") as source:
        for number, line in enumerate(source, 1):
            if not line.strip():
                continue
            try:
                rows.append(json.loads(line))
            except json.JSONDecodeError as exc:
                raise SystemExit(f"Invalid JSON on line {number}: {exc}") from exc
    try:
        splits, summary = split_design_records(rows)
    except ValueError as exc:
        raise SystemExit(str(exc)) from exc
    args.output_dir.mkdir(parents=True, exist_ok=True)
    for name, records in splits.items():
        path = args.output_dir / f"{name}.jsonl"
        path.write_text("".join(json.dumps(row, ensure_ascii=False) + "\n" for row in records), encoding="utf-8")
    print(json.dumps({"rows": {name: len(records) for name, records in splits.items()}, "domain_holdout": summary}, indent=2))

if __name__ == "__main__":
    main()
