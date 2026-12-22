import torch

from model.network import ModelConfig, SkydiveLanguageModel
from model.prepare_dataset import split_records
from model.train import evaluate


def test_topic_split_keeps_complete_topics_together():
    rows = []
    for language in ("Python", "JavaScript", "Java"):
        for topic in ("alpha", "beta", "gamma"):
            for variant in range(2):
                rows.append({
                    "language": language,
                    "topic": topic,
                    "variant": variant,
                    "text": f"{language} {topic} {variant} example",
                })
    splits, summary = split_records(rows)
    topic_sets = {
        name: {(row["language"], row["topic"]) for row in records}
        for name, records in splits.items()
    }
    assert not (topic_sets["train"] & topic_sets["validation"])
    assert not (topic_sets["train"] & topic_sets["test"])
    assert not (topic_sets["validation"] & topic_sets["test"])
    assert len(splits["train"]) == 6
    assert len(splits["validation"]) == 6
    assert len(splits["test"]) == 6
    assert summary["Python"]["validation_topic"] == "beta"


def test_topic_split_rejects_missing_language():
    rows = [
        {"language": "Python", "topic": topic, "text": "sample"}
        for topic in ("a", "b", "c")
    ]
    try:
        split_records(rows)
    except ValueError as exc:
        assert "Missing required languages" in str(exc)
    else:
        raise AssertionError("Expected missing-language validation to fail")


def test_validation_evaluation_returns_finite_loss_and_restores_training_mode():
    model = SkydiveLanguageModel(
        ModelConfig(context_length=8, width=16, layers=1, heads=2, dropout=0.0)
    )
    tokens = torch.randint(0, 256, (100,), dtype=torch.long)
    model.train()
    loss = evaluate(
        model, tokens, context=8, batch_size=2, batches=2,
        device=torch.device("cpu"),
    )
    assert isinstance(loss, float)
    assert torch.isfinite(torch.tensor(loss))
    assert model.training is True


def test_evaluation_preserves_eval_mode():
    model = SkydiveLanguageModel(
        ModelConfig(context_length=8, width=16, layers=1, heads=2, dropout=0.0)
    )
    tokens = torch.randint(0, 256, (100,), dtype=torch.long)
    model.eval()
    evaluate(
        model, tokens, context=8, batch_size=2, batches=2,
        device=torch.device("cpu"),
    )
    assert model.training is False


def test_evaluation_rejects_too_short_validation_data():
    model = SkydiveLanguageModel(
        ModelConfig(context_length=8, width=16, layers=1, heads=2, dropout=0.0)
    )
    with torch.no_grad():
        tokens = torch.randint(0, 256, (9,), dtype=torch.long)
    try:
        evaluate(
            model, tokens, context=8, batch_size=1, batches=1,
            device=torch.device("cpu"),
        )
    except ValueError as exc:
        assert "context + 2" in str(exc)
    else:
        raise AssertionError("Expected short validation input to be rejected")
