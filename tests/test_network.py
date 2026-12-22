import pytest
import torch

from model.network import ModelConfig, SkydiveLanguageModel


def test_forward_returns_logits_and_scalar_loss():
    config = ModelConfig(context_length=12, width=16, layers=2, heads=4, dropout=0.0)
    model = SkydiveLanguageModel(config)
    tokens = torch.randint(0, config.vocab_size, (2, 8))
    targets = torch.randint(0, config.vocab_size, (2, 8))
    logits, loss = model(tokens, targets)
    assert logits.shape == (2, 8, config.vocab_size)
    assert loss is not None and loss.ndim == 0
    assert torch.isfinite(loss)


def test_model_rejects_context_overflow():
    model = SkydiveLanguageModel(ModelConfig(context_length=4, width=8, layers=1, heads=2))
    with pytest.raises(ValueError, match="context window"):
        model(torch.zeros((1, 5), dtype=torch.long))


def test_loss_backpropagates_finite_gradients():
    config = ModelConfig(context_length=8, width=16, layers=1, heads=4, dropout=0.0)
    model = SkydiveLanguageModel(config)
    tokens = torch.randint(0, config.vocab_size, (2, 8))
    _, loss = model(tokens, tokens)
    assert loss is not None
    loss.backward()
    grads = [p.grad for p in model.parameters() if p.grad is not None]
    assert grads
    assert all(torch.isfinite(grad).all() for grad in grads)


def test_model_configuration_is_reflected_in_parameter_count():
    small = SkydiveLanguageModel(ModelConfig(width=16, layers=1, heads=4, context_length=8))
    larger = SkydiveLanguageModel(ModelConfig(width=32, layers=2, heads=4, context_length=8))
    assert sum(p.numel() for p in larger.parameters()) > sum(p.numel() for p in small.parameters())


@pytest.mark.parametrize("kwargs", [
    {"vocab_size": 0}, {"context_length": 0}, {"width": 0},
    {"layers": 0}, {"heads": 0}, {"width": 10, "heads": 3},
    {"dropout": -0.1}, {"dropout": 1.0}, {"dropout": float("nan")},
])
def test_model_config_rejects_invalid_dimensions(kwargs):
    with pytest.raises(ValueError):
        ModelConfig(**kwargs)


@pytest.mark.parametrize("tokens", [
    torch.zeros((4,), dtype=torch.long),
    torch.zeros((1, 0), dtype=torch.long),
    torch.zeros((1, 2), dtype=torch.int32),
    torch.tensor([[0, 256]], dtype=torch.long),
    torch.tensor([[-1, 0]], dtype=torch.long),
])
def test_forward_rejects_invalid_token_inputs(tokens):
    model = SkydiveLanguageModel(ModelConfig(context_length=8, width=16, layers=1, heads=4))
    with pytest.raises(ValueError):
        model(tokens)


def test_forward_rejects_mismatched_or_invalid_targets():
    model = SkydiveLanguageModel(ModelConfig(context_length=8, width=16, layers=1, heads=4))
    tokens = torch.zeros((1, 4), dtype=torch.long)
    with pytest.raises(ValueError, match="same"):
        model(tokens, torch.zeros((1, 3), dtype=torch.long))
    with pytest.raises(ValueError, match="vocabulary"):
        model(tokens, torch.tensor([[0, 0, 0, 256]], dtype=torch.long))
