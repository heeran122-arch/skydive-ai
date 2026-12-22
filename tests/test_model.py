import torch

from model.network import ModelConfig, SkydiveLanguageModel
from model.tokenizer import ByteTokenizer


def test_byte_tokenizer_round_trip():
    tokenizer = ByteTokenizer()
    sample = "Skydive AI: café 🚀"
    assert tokenizer.decode(tokenizer.encode(sample)) == sample


def test_model_logits_and_loss_shapes():
    config = ModelConfig(context_length=16, width=32, layers=2, heads=4, dropout=0.0)
    model = SkydiveLanguageModel(config)
    tokens = torch.randint(0, config.vocab_size, (2, 16))
    logits, loss = model(tokens, tokens)
    assert logits.shape == (2, 16, config.vocab_size)
    assert loss is not None and torch.isfinite(loss)


def test_coding_seed_dataset_has_multiple_languages():
    import json
    from pathlib import Path

    dataset = Path("data/coding_seed.jsonl")
    rows = [json.loads(line) for line in dataset.read_text(encoding="utf-8").splitlines()]
    languages = {
        line.split("]", 1)[0].removeprefix("[LANGUAGE: ")
        for row in rows
        for line in row["text"].splitlines()
        if line.startswith("[LANGUAGE: ")
    }
    assert {"Python", "Java", "JavaScript", "C++", "Rust", "SQL"} <= languages
    assert len(languages) >= 15
