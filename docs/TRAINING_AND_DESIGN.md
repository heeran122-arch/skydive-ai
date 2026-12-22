# Training and design runbook

Skydive's training and product-design work can proceed in parallel, but the model must be trained on a local development computer.

## Dataset status

`data/coding_dataset_v2.jsonl` contains 3,000 JSONL records: 1,000 each for Python, JavaScript, and Java. They are parameterized variations across ten task templates per language. They are a starter curriculum, not a large or diverse production-grade corpus.

The dataset was structurally inspected: 3,000 records parsed, language counts matched the target, and each record contained task, reference-solution, and test sections. This is a structural check only. It does not prove that every reference solution or assertion is correct.

## Prepare and train locally

Follow `docs/LAPTOP_SETUP.md` first, then run from the repository root:

```bash
python -m pytest
python -m model.prepare_dataset
python -m model.train --device auto
python -m model.generate --prompt "def " --tokens 80
```

The preparation step holds out complete topic templates for validation and testing to reduce direct template leakage. Training defaults to `data/splits/train.jsonl`. The current trainer does not yet calculate validation loss or score generated code against the held-out test split. Do not treat a saved checkpoint or falling training loss as proof of coding competence.

## What comes next for evaluation

1. Add a proper validation loop and checkpoint selection.
2. Build isolated per-language compile/run harnesses for held-out tasks.
3. Score correctness, syntax, runtime behavior, and regression results.
4. Expand the curriculum with reviewed, diverse, legally usable examples.
5. Only enable coding features in the desktop UI after measured evaluation.

## Design work in parallel

The desktop prototype now includes Training and Design Studio navigation. The Training view reports repository dataset status and local commands. The Design Studio view is an initial product map for assistant, coding, graphics/livery design, project center, build/test, and safety controls. These screens are informational prototypes, not connected to a trained model or functional editors yet.