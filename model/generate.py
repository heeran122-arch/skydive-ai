"""Generate text from a locally trained Skydive checkpoint."""
from __future__ import annotations

import argparse
from pathlib import Path

import torch

from model.network import ModelConfig, SkydiveLanguageModel
from model.tokenizer import ByteTokenizer


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--checkpoint", type=Path, default=Path("checkpoints/skydive.pt"))
    parser.add_argument("--prompt", required=True)
    parser.add_argument("--tokens", type=int, default=160)
    parser.add_argument("--temperature", type=float, default=0.8)
    args = parser.parse_args()

    if not args.checkpoint.exists():
        parser.error("Checkpoint not found. Train the model first with: python -m model.train")

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    saved = torch.load(args.checkpoint, map_location=device, weights_only=True)
    model = SkydiveLanguageModel(ModelConfig(**saved["config"])).to(device)
    model.load_state_dict(saved["model_state"])
    model.eval()

    tokenizer = ByteTokenizer()
    tokens = torch.tensor([tokenizer.encode(args.prompt)], dtype=torch.long, device=device)
    with torch.no_grad():
        for _ in range(args.tokens):
            context = tokens[:, -model.config.context_length :]
            logits, _ = model(context)
            next_logits = logits[:, -1, :] / max(args.temperature, 1e-4)
            next_token = torch.multinomial(torch.softmax(next_logits, dim=-1), num_samples=1)
            tokens = torch.cat((tokens, next_token), dim=1)
    print(tokenizer.decode(tokens[0].tolist()))


if __name__ == "__main__":
    main()
