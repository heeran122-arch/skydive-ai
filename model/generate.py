"""Generate text from a locally trained Skydive checkpoint."""
from __future__ import annotations

import argparse
from pathlib import Path

import torch

from model.network import ModelConfig, SkydiveLanguageModel
from model.sampling import sample_next_token
from model.tokenizer import ByteTokenizer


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


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate text with a local Skydive checkpoint.")
    parser.add_argument("--checkpoint", type=Path, default=Path("checkpoints/skydive.pt"))
    parser.add_argument("--prompt", required=True)
    parser.add_argument("--tokens", type=int, default=160)
    parser.add_argument("--temperature", type=float, default=0.8)
    parser.add_argument("--top-k", type=int, default=40)
    parser.add_argument("--top-p", type=float, default=0.95)
    parser.add_argument("--device", choices=("auto", "cpu", "cuda", "mps"), default="auto")
    args = parser.parse_args()

    if not args.prompt.strip():
        parser.error("Prompt cannot be empty.")
    if not 1 <= args.tokens <= 4096:
        parser.error("--tokens must be between 1 and 4096.")
    if not 0.05 <= args.temperature <= 5.0:
        parser.error("--temperature must be between 0.05 and 5.")
    if not 0 <= args.top_k <= 256:
        parser.error("--top-k must be between 0 and 256 (0 disables top-k).")
    if not 0.0 < args.top_p <= 1.0:
        parser.error("--top-p must be greater than 0 and at most 1.")
    if not args.checkpoint.is_file():
        parser.error("Checkpoint not found. Train the model first with: python -m model.train")
    try:
        device = choose_device(args.device)
    except ValueError as exc:
        parser.error(str(exc))

    try:
        saved = torch.load(args.checkpoint, map_location=device, weights_only=True)
    except (OSError, RuntimeError, ValueError) as exc:
        parser.error(f"Checkpoint could not be loaded safely: {exc}")
    if not isinstance(saved, dict) or not isinstance(saved.get("config"), dict) or not isinstance(saved.get("model_state"), dict):
        parser.error("Checkpoint format is invalid. Train a fresh checkpoint.")

    try:
        config = ModelConfig(**saved["config"])
        if config.vocab_size != ByteTokenizer.vocab_size:
            parser.error(
                f"Checkpoint vocabulary ({config.vocab_size}) does not match "
                f"the byte tokenizer ({ByteTokenizer.vocab_size})."
            )
        model = SkydiveLanguageModel(config).to(device)
        model.load_state_dict(saved["model_state"], strict=True)
    except (TypeError, ValueError, RuntimeError) as exc:
        parser.error(f"Checkpoint model configuration or weights are invalid: {exc}")

    model.eval()
    tokenizer = ByteTokenizer()
    prompt_ids = tokenizer.encode(args.prompt)
    if not prompt_ids:
        parser.error("Prompt must contain at least one UTF-8 byte.")
    tokens = torch.tensor([prompt_ids], dtype=torch.long, device=device)

    with torch.inference_mode():
        for _ in range(args.tokens):
            context = tokens[:, -model.config.context_length:]
            logits, _ = model(context)
            effective_top_k = min(args.top_k, model.config.vocab_size) if args.top_k else 0
            next_token = sample_next_token(
                logits[:, -1, :],
                temperature=args.temperature,
                top_k=effective_top_k,
                top_p=args.top_p,
            )
            tokens = torch.cat((tokens, next_token), dim=1)

    print(tokenizer.decode(tokens[0].tolist()))


if __name__ == "__main__":
    main()
