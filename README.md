# Skydive AI

Skydive AI is an independent, from-scratch AI research project.

## Current direction

**No hosted model APIs. No OpenRouter integration. No pretrained model weights.**

The repository is being converted from an API-backed desktop prototype into a local AI project. Its first model foundation is a small decoder-only Transformer written in PyTorch, with a fixed byte tokenizer, random weight initialization, a local training loop, checkpoint saving, and local text generation.

This is an honest research baseline, not a capable assistant yet. The included sample dataset is only enough to exercise the pipeline. A useful model requires a much larger, diverse, carefully reviewed and legally usable dataset, substantial compute, validation, and evaluation.

## Repository

- `model/tokenizer.py`: fixed UTF-8 byte tokenizer.
- `model/network.py`: decoder-only causal Transformer.
- `model/train.py`: local next-token training from random initialization.
- `model/generate.py`: local checkpoint inference.
- `model/diagnostics.py`: dataset, parameter, gradient, and finite-loss diagnostics.
- `docs/SELF_DEBUGGING.md`: the safe diagnose-reproduce-patch-verify workflow.
- `data/coding_seed.jsonl`: tiny multi-language coding curriculum seed, not a real training corpus.
- `data/CODING_CURRICULUM.md`: coding-language scope and evaluation requirements.
- `docs/FROM_SCRATCH_MODEL.md`: setup, training, and roadmap.
- `src/`: desktop interface prototype.
- `src-tauri/`: minimal Tauri desktop shell.

## Train locally

Python 3.10+ is required. Install PyTorch appropriate for your machine from the official PyTorch installation selector, then install this project:

```bash
python -m pip install -e ".[test]"
python -m pytest
python -m model.train --data data/coding_seed.jsonl --steps 100
python -m model.generate --prompt "Skydive AI:" --tokens 80
```

The default training settings are deliberately small for a first smoke test. They do not produce ChatGPT-level ability.

## Safety principles

- No hidden screen capture or background recording.
- No computer actions without clear, specific user approval.
- Read-only behavior by default.
- No automatic startup or persistence.
- Training data must be legally usable and must not contain secrets or private records without consent.

## Status

- [x] Remove hosted AI API calls from the native desktop backend.
- [x] Remove API-key settings from the desktop interface.
- [x] Add from-scratch tokenizer and Transformer model foundation.
- [x] Add local training and generation scripts.
- [x] Add dataset and training-step self-diagnostics.
- [x] Document the self-debugging workflow and safe execution boundary.
- [x] Add starter multi-language coding examples and model tests.
- [ ] Run tests on a development machine with PyTorch installed.
- [ ] Build and evaluate a substantial licensed training corpus.
- [ ] Train, validate, and benchmark the local model.
- [ ] Build a sandboxed code-debugging runner with per-language toolchain detection.
- [ ] Connect evaluated local inference to the desktop UI.
- [ ] Expand coding data and validate generated programs across supported languages.
- [ ] Add specialized tools for coding, livery design, research, and approved computer tasks.
