"""Create deterministic topic-held-out train/validation/test JSONL splits."""
from __future__ import annotations
import argparse
import json
from collections import defaultdict
from pathlib import Path
SUPPORTED_LANGUAGES = {'Python', 'JavaScript', 'Java'}

def split_records(rows: list[dict]) -> tuple[dict[str, list[dict]], dict[str, dict]]:
    grouped: dict[str, dict[str, list[dict]]] = defaultdict(lambda: defaultdict(list))
    for index, row in enumerate(rows, 1):
        if not isinstance(row, dict) or not isinstance(row.get('text'), str) or not row['text'].strip():
            raise ValueError(f'Record {index} is missing non-empty text.')
        language, topic = row.get('language'), row.get('topic')
        if language not in SUPPORTED_LANGUAGES or not isinstance(topic, str) or not topic.strip():
            raise ValueError(f'Record {index} has an unsupported language or missing topic.')
        grouped[language][topic].append(row)
    missing = SUPPORTED_LANGUAGES - set(grouped)
    if missing:
        raise ValueError(f'Missing required languages: {sorted(missing)}')
    splits = {'train': [], 'validation': [], 'test': []}
    summary = {}
    for language in sorted(SUPPORTED_LANGUAGES):
        topics = sorted(grouped[language])
        if len(topics) < 3:
            raise ValueError(f'{language} needs at least three distinct topics.')
        validation_topic, test_topic = topics[-2], topics[-1]
        for topic in topics:
            destination = 'test' if topic == test_topic else 'validation' if topic == validation_topic else 'train'
            splits[destination].extend(grouped[language][topic])
        summary[language] = {'train_topics': topics[:-2], 'validation_topic': validation_topic, 'test_topic': test_topic}
    return splits, summary

def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--input', type=Path, default=Path('data/coding_dataset_v2.jsonl'))
    parser.add_argument('--output-dir', type=Path, default=Path('data/splits'))
    args = parser.parse_args()
    rows = []
    with args.input.open(encoding='utf-8') as source:
        for number, line in enumerate(source, 1):
            if not line.strip(): continue
            try: rows.append(json.loads(line))
            except json.JSONDecodeError as exc: raise SystemExit(f'Invalid JSON on line {number}: {exc}') from exc
    try: splits, summary = split_records(rows)
    except ValueError as exc: raise SystemExit(str(exc)) from exc
    args.output_dir.mkdir(parents=True, exist_ok=True)
    for name, records in splits.items():
        target = args.output_dir / f'{name}.jsonl'
        with target.open('w', encoding='utf-8') as output:
            for record in records: output.write(json.dumps(record, ensure_ascii=False) + '\n')
    print(json.dumps({'rows': {name: len(records) for name, records in splits.items()}, 'topic_holdout': summary, 'output_dir': str(args.output_dir)}, indent=2))

if __name__ == '__main__':
    main()