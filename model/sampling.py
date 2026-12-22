"Validated next-token sampling helpers for local inference."
from __future__ import annotations
import torch

def sample_next_token(logits: torch.Tensor, *, temperature: float = 0.8, top_k: int = 40, top_p: float = 0.95) -> torch.Tensor:
    """Sample one token per batch row using temperature, top-k, and nucleus filtering."""
    if logits.ndim != 2 or logits.shape[1] < 1:
        raise ValueError("Logits must have shape [batch, vocabulary] with a non-empty vocabulary.")
    if not torch.isfinite(logits).all().item():
        raise ValueError("Logits contain non-finite values.")
    if not 0.05 <= temperature <= 5.0:
        raise ValueError("Temperature must be between 0.05 and 5.")
    vocab_size = logits.shape[-1]
    if not 0 <= top_k <= vocab_size:
        raise ValueError("top_k must be zero or no larger than the vocabulary.")
    if not 0.0 < top_p <= 1.0:
        raise ValueError("top_p must be greater than zero and at most one.")
    scores = logits / temperature
    if top_k:
        threshold = torch.topk(scores, top_k, dim=-1).values[..., -1, None]
        scores = scores.masked_fill(scores < threshold, float("-inf"))
    if top_p < 1.0:
        sorted_scores, sorted_indices = torch.sort(scores, descending=True, dim=-1)
        sorted_probs = torch.softmax(sorted_scores, dim=-1)
        cumulative = torch.cumsum(sorted_probs, dim=-1)
        remove = cumulative - sorted_probs >= top_p
        sorted_scores = sorted_scores.masked_fill(remove, float("-inf"))
        scores = torch.full_like(scores, float("-inf")).scatter(-1, sorted_indices, sorted_scores)
    probabilities = torch.softmax(scores, dim=-1)
    if not torch.isfinite(probabilities).all().item():
        raise FloatingPointError("Sampling produced invalid probabilities.")
    return torch.multinomial(probabilities, num_samples=1)
