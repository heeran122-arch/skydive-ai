# Skydive AI: from-scratch model foundation

## What this is

The first local research baseline is a decoder-only, causal Transformer language model. It uses a fixed UTF-8 byte tokenizer and initializes all neural-network weights randomly. It does not download or load pretrained model weights and it does not call a hosted model API.

## What this is not

This tiny baseline is not ChatGPT-level, does not know facts until they appear in training data, and is not a production assistant. The starter JSONL file is only a smoke-test dataset. It is far too small to teach useful general language ability.

## Install

Use Python 3.10+ and install PyTorch for the computer's operating system and accelerator:

```bash
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
python -m pip install --upgrade pip
python -m pip install -e ".[test]"
```

## Prepare and train from random initialization

```bash
python data/generate_coding_dataset.py
python -m tools.validate_dataset
python -m model.prepare_dataset
python -m pytest
python -m model.train --device auto
```

The generated curriculum contains 10 task patterns and 100 parameter variations per language. Its reference tests are starter examples, not an independently authored or comprehensive coding benchmark. The short command is only a pipeline test. Training selects the best checkpoint by validation loss and then reports token loss on a separate held-out test split. This is a leakage check and language-model metric, not proof that generated code works. Coding ability must be measured with held-out executable tests. For useful results, the project needs a carefully curated, diverse, legally usable dataset, much larger compute, longer training, validation data, and repeated evaluation. Do not put private conversations, credentials, personal records, or copyrighted books into the dataset without appropriate rights and consent.

## Generate

```bash
python -m model.generate --prompt "Skydive AI:" --tokens 100
```

Generation requires a checkpoint created by training.

## First architecture

- Fixed byte tokenizer (256 token IDs)
- Token and position embeddings
- Causal self-attention Transformer blocks
- Feed-forward layers, residual connections, and layer normalization
- Next-byte prediction objective
- Local PyTorch training and checkpoint files

## Next research milestones

1. Validate the implementation and deterministic training.
2. Create a properly licensed training corpus and held-out validation set.
3. Add evaluation for language quality, factuality, coding, and safety.
4. Improve tokenizer efficiency and model architecture after measuring the baseline.
5. Design separate, permission-gated tools for web research, code execution, livery/image design, and computer interaction. Tools are not model intelligence and must be independently secured.
6. Only connect the trained local inference engine to the desktop interface after it passes evaluation.
