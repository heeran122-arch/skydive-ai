# Vexa AI

Vexa AI is an independent, from-scratch AI research project.

## Current direction

**No hosted model APIs. No OpenRouter integration. No pretrained model weights.**

The repository is being converted from an API-backed desktop prototype into a local AI project. Its first model foundation is a small decoder-only Transformer written in PyTorch, with a fixed byte tokenizer, random weight initialization, a local training loop, checkpoint saving, and local text generation.

This is an honest research baseline, not a capable assistant yet. The generated 4,500-row dataset is a starter curriculum with 15 task patterns and 100 parameter variations per language. Many solutions repeat by design, so this is not 4,500 independently authored programs and is not enough to train a capable coding model. A useful model requires a much larger, diverse, carefully reviewed and legally usable dataset, substantial compute, validation, and evaluation.

## Installation

Vexa is being prepared for native Windows/macOS packages and an installable Chrome/Chromebook PWA. See [installation guide](docs/INSTALLATION.md) for platform differences and current limitations. The browser app requires HTTPS deployment; native Ollama vision currently requires the Tauri desktop build.

## Repository

- `model/tokenizer.py`: fixed UTF-8 byte tokenizer.
- `model/network.py`: decoder-only causal Transformer.
- `model/train.py`: local next-token training with held-out validation and best-checkpoint selection.
- `model/prepare_dataset.py`: deterministic topic-held-out train/validation/test split preparation.
- `model/generate.py`: local checkpoint inference with checkpoint validation.
- `model/sampling.py`: validated temperature, top-k, and nucleus sampling.
- `model/diagnostics.py`: dataset, parameter, gradient, and finite-loss diagnostics.
- `docs/SELF_DEBUGGING.md`: the safe diagnose-reproduce-patch-verify workflow.
- `tools/repair.py`: temporary-copy patch validation, sandboxed tests, and accept-on-pass repair runner.
- `tools/sandbox.py`: Docker-only isolated command runner with no-network and resource limits.
- `Dockerfile.sandbox`: local image containing common language toolchains.
- `docs/AUTO_REPAIR_AND_SANDBOX.md`: setup and usage instructions.
- `data/coding_dataset_v2.jsonl`: generated coding curriculum (1,500 each for Python, JavaScript, and Java).
- `data/generate_coding_dataset.py`: reproducible generator for the parameterized coding corpus.
- `data/generate_design_dataset.py`: reproducible generator for 150 synthetic design briefs across six design domains.
- `docs/DESIGN_CAPABILITY.md`: design curriculum, limitations, and training roadmap.
- `data/coding_seed.jsonl`: original tiny starter seed.
- `data/CODING_CURRICULUM.md`: coding-language scope and evaluation requirements.
- `docs/FROM_SCRATCH_MODEL.md`: setup, training, and roadmap.
- `docs/LOCAL_INFERENCE.md`: inference options and checkpoint requirements.
- `docs/MODEL_TESTING.md`: model tensor, loss, and gradient test scope.
- `src/`: desktop interface with training dashboard, interactive coding editor, vehicle-livery concept workspace, screen understanding, virtual filming, and video editing workspaces.
- `src/screen/ScreenCapture.tsx`: user-selected screen/window capture, local OCR, common error detection, and screenshot analysis through a locally running Ollama vision-language model.
- `src/video/VideoStudio.tsx`: permission-gated screen/camera recording plus a multi-clip editor with trim, split, reorder, title overlay, and WebM export.
- `docs/VIDEO_STUDIO.md`: filming and editing capabilities, setup expectations, privacy boundaries, and remaining work.
- `src-tauri/src/main.rs`: native local vision bridge to Ollama using the Qwen2.5-VL 3B model by default.
- `docs/SCREEN_SHARING.md`: screen capture behavior, privacy boundaries, and current integration limits.
- `src-tauri/`: minimal Tauri desktop shell.

## Sandboxed code checks and automatic repair

Build the isolated toolchain image once (Docker required):

```bash
docker build -f Dockerfile.sandbox -t skydive-ai-sandbox:local .
```

Run tests without executing project code directly on the host:

```bash
python -m tools.sandbox --workspace . -- python -m pytest -q
```

Test a proposed unified-diff repair in a temporary copy. The patch is copied back only if all checks pass:

```bash
python -m tools.repair --root . --patch repair.patch
```

See `docs/AUTO_REPAIR_AND_SANDBOX.md`. The repair runner verifies a supplied patch; the model does not yet autonomously generate reliable patches. It does not commit or push changes.

## Train locally on a laptop

Training supports Windows, macOS, and Linux with Python 3.10+. CPU is the compatibility baseline; CUDA and Apple MPS are selected automatically when available. No dedicated GPU is required for the tiny starter model. Hardware limits still apply, and this is not a promise that every laptop can train a large model.

Follow [the cross-platform laptop setup guide](docs/LAPTOP_SETUP.md). After installing PyTorch and pytest, run:

```bash
python data/generate_coding_dataset.py
python -m model.prepare_dataset
python -m pytest
python -m model.train --device auto
python -m model.generate --prompt "Vexa AI:" --tokens 80
```

The trainer reports train, validation, and held-out test token loss and saves the checkpoint with the best validation loss. The default settings are deliberately small for a pipeline smoke test. They do not produce ChatGPT-level ability.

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
- [x] Add topic-held-out validation and best-validation checkpoint selection.
- [x] Add dataset and training-step self-diagnostics.
- [x] Document the self-debugging workflow and safe execution boundary.
- [x] Add 1,500 parameterized starter examples each for Python, JavaScript, and Java.
- [x] Expand the generated curriculum to 15 task patterns per language and validate generated reference examples.
- [ ] Run tests on a development machine with PyTorch installed and confirm GitHub Actions can start.
- [ ] Build and evaluate a substantial licensed training corpus.
- [x] Report token loss on a separate held-out test split after training.
- [ ] Train, validate, and benchmark the local model with executable coding evaluations.
- [x] Add Docker-only sandbox execution with network disabled and resource limits.
- [x] Add automatic patch validation, temporary-copy repair, and accept-on-regression-pass workflow.
- [x] Add repair-runner safety tests.
- [ ] Connect model-generated repair proposals to the repair runner.
- [ ] Add language-specific compile/test profiles for every supported language.
- [ ] Connect the from-scratch Vexa research checkpoint to the desktop UI after meaningful evaluation.
- [x] Add a separate local Ollama chat bridge for usable desktop conversations (not a Vexa-trained model).
- [x] Add local multimodal screenshot analysis through Ollama and Qwen2.5-VL.
- [x] Connect the desktop assistant chat UI to a local Ollama text model, with bounded conversation input and explicit model availability checks.
- [ ] Bundle and test the local vision runtime/model setup across Windows, macOS, and Linux.
- [ ] Expand coding data and validate generated programs across supported languages.
- [x] Add first interactive coding-editor and livery-concept UI prototypes.
- [x] Add permission-gated screen/camera video recording with WebM download.
- [x] Add a starter multi-clip video editor with trim, split, reorder, title overlay, and local WebM export.
- [ ] Add advanced editing features listed in [Video Studio documentation](docs/VIDEO_STUDIO.md).
- [x] Add starter sedan/SUV panel atlases, SVG/PNG texture export, and local project save/import/export.
- [ ] Validate game-specific UV coordinates and mesh alignment for supported vehicles.

## Video Studio

See [Virtual Filming and Video Editing](docs/VIDEO_STUDIO.md). The first implementation supports explicit screen/camera capture and basic multi-clip editing. Advanced effects, captions, multi-track mixing, and game camera automation are not yet implemented.

## Design Studio

Vexa now includes a first procedural 3D geometry exporter. See [Design Studio documentation](docs/DESIGN_STUDIO.md) and generate an editable OBJ/MTL phone blockout with:

```bash
python -m design.mesh_builder design/examples/modern_phone.json --output exports/modern_phone.obj
```

This is a deterministic geometry foundation, not yet a prompt-driven trained 3D generator or image-generation model. The design curriculum is separate from the actual geometry tools.


## Local AI vision setup

Full screenshot understanding currently runs through a local Ollama service in the Tauri desktop app. Install Ollama, then run:

```bash
ollama pull qwen2.5vl:3b
```

Start Ollama and Vexa AI, open Screen sharing, capture a screenshot, and choose **Understand this screen with AI**. The screenshot is sent to the local Ollama service on your computer, not a hosted AI API. This model is a local open-weight dependency, not Vexa's from-scratch Transformer. See [screen vision setup and limitations](docs/SCREEN_SHARING.md).
