import pytest
import torch
from model.sampling import sample_next_token

def test_sampling_returns_one_valid_token_per_batch():
    torch.manual_seed(7)
    result = sample_next_token(torch.randn(3, 16), temperature=0.8, top_k=8, top_p=0.9)
    assert result.shape == (3, 1)
    assert torch.all((result >= 0) & (result < 16))

def test_top_k_one_always_selects_highest_logit():
    logits = torch.tensor([[0.0, 4.0, 1.0]])
    for _ in range(5):
        assert sample_next_token(logits, top_k=1, top_p=1.0).item() == 1

@pytest.mark.parametrize("kwargs", [
    {"temperature": 0.0}, {"temperature": 6.0}, {"top_k": -1},
    {"top_k": 4}, {"top_p": 0.0}, {"top_p": 1.1},
])
def test_invalid_sampling_settings_are_rejected(kwargs):
    with pytest.raises(ValueError):
        sample_next_token(torch.zeros(1, 3), **kwargs)

def test_non_finite_logits_are_rejected():
    with pytest.raises(ValueError, match="non-finite"):
        sample_next_token(torch.tensor([[0.0, float("nan")]]))

def test_top_p_one_returns_valid_shape():
    result = sample_next_token(torch.tensor([[1.0, 2.0, 3.0]]), top_k=0, top_p=1.0)
    assert result.shape == (1, 1)
