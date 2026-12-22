"""A deliberately simple, fixed byte tokenizer.

Every UTF-8 byte maps to one token ID (0..255). This avoids external
tokenizer downloads and makes the first model fully reproducible.
"""
from __future__ import annotations


class ByteTokenizer:
    vocab_size = 256

    def encode(self, text: str) -> list[int]:
        return list(text.encode("utf-8"))

    def decode(self, token_ids: list[int]) -> str:
        data = bytes(max(0, min(255, int(token_id))) for token_id in token_ids)
        return data.decode("utf-8", errors="replace")
