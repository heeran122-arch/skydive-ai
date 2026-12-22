"""Small decoder-only Transformer initialized from random weights."""
from __future__ import annotations

from dataclasses import asdict, dataclass
import math

import torch
from torch import nn


@dataclass
class ModelConfig:
    vocab_size: int = 256
    context_length: int = 256
    width: int = 256
    layers: int = 4
    heads: int = 4
    dropout: float = 0.1

    def __post_init__(self) -> None:
        for name in ("vocab_size", "context_length", "width", "layers", "heads"):
            value = getattr(self, name)
            if isinstance(value, bool) or not isinstance(value, int) or value < 1:
                raise ValueError(f"{name} must be a positive integer.")
        if self.width % self.heads:
            raise ValueError("width must be divisible by heads.")
        if isinstance(self.dropout, bool) or not isinstance(self.dropout, (int, float)) or not math.isfinite(self.dropout) or not 0.0 <= self.dropout < 1.0:
            raise ValueError("dropout must be finite and in the range [0, 1).")


class CausalBlock(nn.Module):
    def __init__(self, config: ModelConfig) -> None:
        super().__init__()
        self.norm1 = nn.LayerNorm(config.width)
        self.attention = nn.MultiheadAttention(
            config.width, config.heads, dropout=config.dropout, batch_first=True
        )
        self.norm2 = nn.LayerNorm(config.width)
        self.feed_forward = nn.Sequential(
            nn.Linear(config.width, 4 * config.width),
            nn.GELU(),
            nn.Linear(4 * config.width, config.width),
            nn.Dropout(config.dropout),
        )
        self.dropout = nn.Dropout(config.dropout)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        length = x.size(1)
        causal_mask = torch.triu(
            torch.ones(length, length, device=x.device, dtype=torch.bool), diagonal=1
        )
        normalized = self.norm1(x)
        attended, _ = self.attention(
            normalized, normalized, normalized, attn_mask=causal_mask, need_weights=False
        )
        x = x + self.dropout(attended)
        return x + self.feed_forward(self.norm2(x))


class SkydiveLanguageModel(nn.Module):
    """A small GPT-style model. It does not load pretrained parameters."""

    def __init__(self, config: ModelConfig | None = None) -> None:
        super().__init__()
        self.config = config or ModelConfig()
        self.token_embedding = nn.Embedding(self.config.vocab_size, self.config.width)
        self.position_embedding = nn.Embedding(self.config.context_length, self.config.width)
        self.blocks = nn.ModuleList(
            CausalBlock(self.config) for _ in range(self.config.layers)
        )
        self.final_norm = nn.LayerNorm(self.config.width)
        self.language_head = nn.Linear(self.config.width, self.config.vocab_size, bias=False)
        self.language_head.weight = self.token_embedding.weight
        self.apply(self._initialize)

    @staticmethod
    def _initialize(module: nn.Module) -> None:
        if isinstance(module, (nn.Linear, nn.Embedding)):
            nn.init.normal_(module.weight, mean=0.0, std=0.02)
            if isinstance(module, nn.Linear) and module.bias is not None:
                nn.init.zeros_(module.bias)

    def forward(
        self, token_ids: torch.Tensor, targets: torch.Tensor | None = None
    ) -> tuple[torch.Tensor, torch.Tensor | None]:
        if not isinstance(token_ids, torch.Tensor) or token_ids.ndim != 2:
            raise ValueError("token_ids must be a rank-2 tensor with shape [batch, sequence].")
        batch, length = token_ids.shape
        if batch < 1 or length < 1:
            raise ValueError("token_ids cannot have an empty batch or sequence.")
        if token_ids.dtype != torch.long:
            raise ValueError("token_ids must use torch.long dtype.")
        if token_ids.device.type != self.token_embedding.weight.device.type or token_ids.device != self.token_embedding.weight.device:
            raise ValueError("token_ids and model parameters must be on the same device.")
        if length > self.config.context_length:
            raise ValueError("Input is longer than the model context window.")
        if torch.any(token_ids < 0).item() or torch.any(token_ids >= self.config.vocab_size).item():
            raise ValueError("token_ids contain values outside the configured vocabulary.")

        if targets is not None:
            if not isinstance(targets, torch.Tensor) or targets.shape != token_ids.shape:
                raise ValueError("targets must have the same [batch, sequence] shape as token_ids.")
            if targets.dtype != torch.long:
                raise ValueError("targets must use torch.long dtype.")
            if targets.device != token_ids.device:
                raise ValueError("targets and token_ids must be on the same device.")
            if torch.any(targets < 0).item() or torch.any(targets >= self.config.vocab_size).item():
                raise ValueError("targets contain values outside the configured vocabulary.")

        positions = torch.arange(length, device=token_ids.device)
        x = self.token_embedding(token_ids) + self.position_embedding(positions)[None, :, :]
        for block in self.blocks:
            x = block(x)
        logits = self.language_head(self.final_norm(x))
        loss = None
        if targets is not None:
            loss = nn.functional.cross_entropy(
                logits.reshape(-1, self.config.vocab_size), targets.reshape(-1)
            )
        return logits, loss

    def config_dict(self) -> dict:
        return asdict(self.config)
