# Training and design runbook

## Phase 1: local model training pipeline

The starter dataset contains 3,000 JSONL records: 1,000 each for Python, JavaScript, and Java. They are parameterized variations across ten task templates per language, not 3,000 independently authored programs or a production-grade corpus.

The dataset was structurally inspected: all 3,000 records parse and have task, reference-solution, and test sections. This does not prove every reference solution or assertion is correct.

### Prepare, test, and train

Follow `docs/LAPTOP_SETUP.md`, then run these commands from the repository root:

```bash
python -m model.prepare_dataset
python -m pytest
python -m model.train --device auto
python -m model.generate --prompt "def " --tokens 80
```

The splitter holds out complete task topics, rather than randomly splitting near-identical parameter variations. With the current corpus it creates 2,400 training rows, 300 validation rows, and 300 test rows.

The trainer evaluates held-out validation loss at a configurable interval and saves the checkpoint with the best validation loss. It writes `checkpoints/training_metrics.json` with the loss history. Validation loss is not a code-correctness score; the held-out test split still needs a language-specific compile/run harness.

### Training limitations

- The byte-level tokenizer and small decoder-only Transformer are a research baseline initialized from random weights.
- The synthetic dataset is small and repetitive. It cannot make this model a ChatGPT-level assistant or a reliable multi-language coding model.
- The training command runs on the user's computer. A GitHub commit does not train model weights.
- A real coding evaluation must compile or execute held-out tasks in an isolated sandbox, compare outputs to expected behavior, and report per-language pass rates.
- Do not enable AI-generated code execution on the host machine. Use the Docker sandbox and explicit review/approval gates.

## Phase 2: product interface design

The desktop prototype includes an assistant landing page, training dashboard, settings and safety page, interactive coding editor, product design map, and an interactive vehicle-livery concept panel. The editor supports drafting and copying text. The livery concept supports live color and lettering changes.

These screens are front-end prototypes. The local model is not wired into chat, the editor does not execute code, the livery preview is not a UV-mapped game asset, and the sandbox is not yet connected to the interface. Those integrations require separate implementation and verification.

## Automated checks

GitHub Actions builds the React/TypeScript frontend, prepares dataset splits, runs Python tests, and performs a tiny training smoke test. A green workflow confirms those checks only; it does not establish model capability or production readiness.