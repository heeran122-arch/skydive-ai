# Run Skydive AI on a laptop

## Supported computers

The training code is designed for Windows, macOS, and Linux laptops with Python 3.10 or newer. It uses CPU mode as the compatibility baseline. When available, it automatically selects NVIDIA CUDA or Apple Silicon MPS acceleration.

No dedicated graphics card is required for the tiny starter model. A faster computer is helpful for longer experiments. This does not mean every laptop can train a large modern AI model: memory, processor speed, operating-system support, and available disk space still matter. ChromeOS may require a supported Linux development environment and is not guaranteed.

## 1. Install Python

Install Python 3.10 or newer from https://www.python.org/downloads/ . On Windows, select the option to add Python to PATH during installation.

## 2. Get the project

Install Git from https://git-scm.com/downloads/ if needed, then run:

```bash
git clone https://github.com/heeran122-arch/skydive-ai.git
cd skydive-ai
```

Alternatively, download the repository ZIP from GitHub and extract it.

## 3. Create an isolated Python environment

Windows PowerShell:

```powershell
py -3 -m venv .venv
.venv\Scripts\Activate.ps1
```

macOS or Linux:

```bash
python3 -m venv .venv
source .venv/bin/activate
```

If PowerShell blocks activation, use the environment's interpreter directly: `.venv\Scripts\python.exe`.

## 4. Install PyTorch

Use the official selector at https://pytorch.org/get-started/locally/ to choose the correct command for your operating system and hardware. For a basic CPU-only setup, the standard pip installation is:

```bash
python -m pip install --upgrade pip
python -m pip install torch
```

Then install the project test tools:

```bash
python -m pip install pytest
```

## 5. Check and train

```bash
python -m compileall -q model tests tools
python data/generate_coding_dataset.py
python -m tools.validate_dataset
python -m model.prepare_dataset
python -m pytest
python -m model.train --device auto
```

The default profile is deliberately small: batch size 4, context 128, width 64, and 2 Transformer layers. It evaluates held-out validation loss every 25 steps and saves the checkpoint with the best validation loss. It is a compatibility smoke test, not meaningful assistant training.

To force CPU mode on a low-powered computer:

```bash
python -m model.train --device cpu --batch-size 1 --context 64 --width 32 --layers 1 --heads 4 --steps 50
```

To use a specific supported accelerator, pass `--device cuda` or `--device mps`. The automatic mode chooses CUDA, then Apple MPS, then CPU.

## 6. Generate from the saved checkpoint

```bash
python -m model.generate --prompt "Write a Python function that adds two numbers:" --tokens 80
```

## Important limits

- This repository's starter dataset is tiny and cannot teach reliable coding.
- Training a useful general-purpose coding assistant from random initialization requires a large, licensed dataset and substantial compute, typically beyond an ordinary laptop.
- The first goal on a laptop is to prove the training pipeline works and save a checkpoint.
- Do not train on private conversations, credentials, or data you do not have rights to use.
