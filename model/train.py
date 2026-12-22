"""Train Skydive's randomly initialized language model on local JSONL text."""
from __future__ import annotations

import argparse
import json
import random
from pathlib import Path

import torch

from model.diagnostics import inspect_model, require_finite_loss, validate_jsonl_dataset
from model.network import ModelConfig, SkydiveLanguageModel
from model.tokenizer import ByteTokenizer


def read_training_text(path: Path) -> str:
    pieces: list[str] = []
    for line_number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        try:
            item = json.loads(line)
        except json.JSONDecodeError as exc:
            raise ValueError(f"Invalid JSON on line {line_number}: {exc}") from exc
        if isinstance(item.get("text"), str):
            pieces.append(item["text"])
        elif isinstance(item.get("messages"), list):
            for message in item["messages"]:
                if isinstance(message, dict) and isinstance(message.get("content"), str):
                    pieces.append(f"{message.get('role', 'user')}: {message['content']}")
        else:
            raise ValueError(f"Line {line_number} needs a string 'text' or a 'messages' array.")
    if not pieces:
        raise ValueError("The dataset contains no training text.")
    return "\n\n".join(pieces)


def choose_device(requested: str) -> torch.device:
    if requested == "auto":
        if torch.cuda.is_available():
            requested = "cuda"
        elif hasattr(torch.backends, "mps") and torch.backends.mps.is_available():
            requested = "mps"
        else:
            requested = "cpu"
    if requested == "cuda" and not torch.cuda.is_available():
        raise ValueError("CUDA was requested but is unavailable.")
    if requested == "mps" and not (hasattr(torch.backends, "mps") and torch.backends.mps.is_available()):
        raise ValueError("Apple MPS was requested but is unavailable.")
    return torch.device(requested)


def main() -> None:
    parser = argparse.ArgumentParser(description="Train Skydive AI locally on supported laptop hardware.")
    parser.add_argument("--data", type=Path, default=Path("data/coding_dataset_v2.jsonl"))
    parser.add_argument("--output", type=Path, default=Path("checkpoints/skydive.pt"))
    parser.add_argument("--steps", type=int, default=200)
    parser.add_argument("--batch-size", type=int, default=4)
    parser.add_argument("--context", type=int, default=128)
    parser.add_argument("--width", type=int, default=64)
    parser.add_argument("--layers", type=int, default=2)
    parser.add_argument("--heads", type=int, default=4)
    parser.add_argument("--learning-rate", type=float, default=3e-4)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--device", choices=("auto", "cpu", "cuda", "mps"), default="auto")
    parser.add_argument("--threads", type=int, default=0, help="CPU threads; 0 selects a conservative default.")
    args = parser.parse_args()

    if args.steps < 1 or args.batch_size < 1:
        parser.error("--steps and --batch-size must be positive")
    if args.width < 1 or args.layers < 1 or args.heads < 1 or args.context < 2:
        parser.error("Model dimensions must be positive and context must be at least 2")
    if args.width % args.heads != 0:
        parser.error("--width must be divisible by --heads")
    if args.threads < 0:
        parser.error("--threads cannot be negative")

    try:
        device = choose_device(args.device)
    except ValueError as exc:
        parser.error(str(exc))

    if args.threads:
        torch.set_num_threads(args.threads)
    elif device.type == "cpu":
        torch.set_num_threads(max(1, min(4, torch.get_num_threads())))

    random.seed(args.seed)
    torch.manual_seed(args.seed)
    if device.type == "cuda":
        torch.cuda.manual_seed_all(args.seed)

    dataset_report = validate_jsonl_dataset(args.data)
    if not dataset_report["healthy"]:
        raise ValueError(f"Dataset validation failed: {dataset_report['errors']}")
    print(f"Dataset check: {dataset_report['rows']} records, {dataset_report['characters']} characters")
    print(f"Training device: {device}; CPU threads: {torch.get_num_threads()}")

    tokenizer = ByteTokenizer()
    encoded = torch.tensor(tokenizer.encode(read_training_text(args.data)), dtype=torch.long)
    if len(encoded) <= args.context + 1:
        raise ValueError(f"Need more than {args.context + 1} bytes of training text; found {len(encoded)}.")

    config = ModelConfig(
        context_length=args.context, width=args.width, layers=args.layers, heads=args.heads
    )
    model = SkydiveLanguageModel(config).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)
    model.train()

    def batch() -> tuple[torch.Tensor, torch.Tensor]:
        starts = torch.randint(0, len(encoded) - args.context - 1, (args.batch_size,))
        x = torch.stack([encoded[i : i + args.context] for i in starts]).to(device)
        y = torch.stack([encoded[i + 1 : i + args.context + 1] for i in starts]).to(device)
        return x, y

    for step in range(1, args.steps + 1):
        inputs, targets = batch()
        _, loss = model(inputs, targets)
        assert loss is not None
        require_finite_loss(loss)
        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        health = inspect_model(model)
        if not health["healthy"] or health["non_finite_gradients"]:
            raise FloatingPointError(f"Model gradient diagnostics failed: {health['issues']}")
        torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        optimizer.step()
        if step == 1 or step % 25 == 0:
            print(f"step {step:>5}/{args.steps} | loss {loss.item():.4f} | device {device}")

    args.output.parent.mkdir(parents=True, exist_ok=True)
    torch.save(
        {"config": model.config_dict(), "model_state": model.state_dict(), "seed": args.seed},
        args.output,
    )
    print(f"Saved local checkpoint: {args.output}")
    print("This checkpoint is a tiny research baseline, not a capable assistant model.")


if __name__ == "__main__":
    main()
