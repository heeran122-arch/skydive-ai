"""Train a small from-scratch baseline and select checkpoints by held-out loss."""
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
    pieces = []
    for number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        item = json.loads(line)
        if isinstance(item, dict) and isinstance(item.get("text"), str):
            pieces.append(item["text"])
        elif isinstance(item, dict) and isinstance(item.get("messages"), list):
            for message in item["messages"]:
                if isinstance(message, dict) and isinstance(message.get("content"), str):
                    pieces.append(f"{message.get('role', 'user')}: {message['content']}")
        else:
            raise ValueError(f"Line {number} needs text or a messages array.")
    if not pieces:
        raise ValueError(f"{path} contains no usable training text.")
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
    if requested == "mps" and not (
        hasattr(torch.backends, "mps") and torch.backends.mps.is_available()
    ):
        raise ValueError("Apple MPS was requested but is unavailable.")
    return torch.device(requested)


def encode_file(path: Path, tokenizer: ByteTokenizer, context: int) -> torch.Tensor:
    report = validate_jsonl_dataset(path)
    if not report["healthy"]:
        raise ValueError(f"Dataset validation failed for {path}: {report['errors']}")
    encoded = torch.tensor(tokenizer.encode(read_training_text(path)), dtype=torch.long)
    if len(encoded) <= context + 1:
        raise ValueError(f"{path} needs more than {context + 1} bytes; found {len(encoded)}.")
    return encoded


def evaluate(model, encoded: torch.Tensor, context: int, batch_size: int, batches: int, device: torch.device) -> float:
    if encoded.ndim != 1:
        raise ValueError("Validation tokens must be a one-dimensional tensor.")
    if context < 1 or batch_size < 1 or batches < 1:
        raise ValueError("Validation context, batch size, and batch count must be positive.")
    if len(encoded) <= context + 1:
        raise ValueError("Validation tokens must contain at least context + 2 tokens.")
    was_training = model.training
    model.eval()
    losses = []
    try:
        with torch.no_grad():
            for _ in range(batches):
                # The highest valid start is len(encoded) - context - 1.
                starts = torch.randint(0, len(encoded) - context, (batch_size,))
                x = torch.stack([encoded[i:i + context] for i in starts]).to(device)
                y = torch.stack([encoded[i + 1:i + context + 1] for i in starts]).to(device)
                _, loss = model(x, y)
                if loss is None or not torch.isfinite(loss).item():
                    raise FloatingPointError("Validation produced a non-finite loss.")
                losses.append(float(loss.item()))
    finally:
        model.train(was_training)
    return sum(losses) / len(losses)


def main() -> None:
    parser = argparse.ArgumentParser(description="Train Skydive locally and monitor held-out validation loss.")
    parser.add_argument("--data", type=Path, default=Path("data/splits/train.jsonl"))
    parser.add_argument("--validation-data", type=Path, default=Path("data/splits/validation.jsonl"))
    parser.add_argument("--test-data", type=Path, default=Path("data/splits/test.jsonl"))
    parser.add_argument("--output", type=Path, default=Path("checkpoints/skydive.pt"))
    parser.add_argument("--metrics", type=Path, default=Path("checkpoints/training_metrics.json"))
    parser.add_argument("--steps", type=int, default=200)
    parser.add_argument("--batch-size", type=int, default=4)
    parser.add_argument("--context", type=int, default=128)
    parser.add_argument("--width", type=int, default=64)
    parser.add_argument("--layers", type=int, default=2)
    parser.add_argument("--heads", type=int, default=4)
    parser.add_argument("--learning-rate", type=float, default=3e-4)
    parser.add_argument("--eval-interval", type=int, default=25)
    parser.add_argument("--eval-batches", type=int, default=10)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--device", choices=("auto", "cpu", "cuda", "mps"), default="auto")
    parser.add_argument("--threads", type=int, default=0)
    args = parser.parse_args()
    if min(args.steps, args.batch_size, args.eval_interval, args.eval_batches) < 1:
        parser.error("steps, batch size, evaluation interval, and evaluation batches must be positive")
    if min(args.width, args.layers, args.heads) < 1 or args.context < 2 or args.width % args.heads:
        parser.error("invalid model dimensions; width must be divisible by heads and context >= 2")
    if args.threads < 0 or not (0.0 < args.learning_rate < float("inf")):
        parser.error("threads cannot be negative and learning rate must be finite and positive")
    if not args.validation_data.exists() or not args.test_data.exists():
        parser.error("Validation/test split not found. Run: python -m model.prepare_dataset")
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
    tokenizer = ByteTokenizer()
    train_tokens = encode_file(args.data, tokenizer, args.context)
    validation_tokens = encode_file(args.validation_data, tokenizer, args.context)
    test_tokens = encode_file(args.test_data, tokenizer, args.context)
    config = ModelConfig(context_length=args.context, width=args.width, layers=args.layers, heads=args.heads)
    model = SkydiveLanguageModel(config).to(device)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.learning_rate)
    best_validation = float("inf")
    history = []

    def train_batch():
        starts = torch.randint(0, len(train_tokens) - args.context, (args.batch_size,))
        x = torch.stack([train_tokens[i:i + args.context] for i in starts]).to(device)
        y = torch.stack([train_tokens[i + 1:i + args.context + 1] for i in starts]).to(device)
        return x, y

    print(f"Train records: {validate_jsonl_dataset(args.data)['rows']}; validation records: {validate_jsonl_dataset(args.validation_data)['rows']}")
    print(f"Device: {device}; parameters: {sum(p.numel() for p in model.parameters()):,}")
    for step in range(1, args.steps + 1):
        model.train()
        inputs, targets = train_batch()
        _, loss = model(inputs, targets)
        if loss is None:
            raise RuntimeError("Training loss was not produced.")
        require_finite_loss(loss)
        optimizer.zero_grad(set_to_none=True)
        loss.backward()
        health = inspect_model(model)
        if not health["healthy"] or health["gradient_count"] == 0 or health["non_finite_gradients"]:
            raise FloatingPointError(f"Model diagnostics failed: {health['issues']}")
        grad_norm = torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
        if not torch.isfinite(grad_norm).item():
            raise FloatingPointError("Gradient norm became non-finite during clipping.")
        optimizer.step()
        if step == 1 or step % args.eval_interval == 0 or step == args.steps:
            validation_loss = evaluate(model, validation_tokens, args.context, args.batch_size, args.eval_batches, device)
            train_loss = float(loss.item())
            history.append({"step": step, "train_loss": train_loss, "validation_loss": validation_loss})
            print(f"step {step:>5}/{args.steps} | train {train_loss:.4f} | validation {validation_loss:.4f}")
            if validation_loss < best_validation:
                best_validation = validation_loss
                args.output.parent.mkdir(parents=True, exist_ok=True)
                torch.save({"config": model.config_dict(), "model_state": model.state_dict(), "seed": args.seed, "step": step, "best_validation_loss": best_validation}, args.output)
    checkpoint = torch.load(args.output, map_location=device, weights_only=False)
    model.load_state_dict(checkpoint["model_state"])
    test_loss = evaluate(model, test_tokens, args.context, args.batch_size, args.eval_batches, device)
    args.metrics.parent.mkdir(parents=True, exist_ok=True)
    args.metrics.write_text(json.dumps({"device": str(device), "steps": args.steps, "best_validation_loss": best_validation, "held_out_test_loss": test_loss, "history": history, "warning": "Token loss is not a code-correctness score. Run held-out program execution tests before claiming coding ability."}, indent=2), encoding="utf-8")
    print(f"Held-out test loss: {test_loss:.4f} (token prediction only; not a coding benchmark)")
    print(f"Saved best-validation checkpoint: {args.output}")
    print(f"Saved training metrics: {args.metrics}")
    print("Research baseline only: this tiny model is not a capable general-purpose coding assistant.")


if __name__ == "__main__":
    main()
