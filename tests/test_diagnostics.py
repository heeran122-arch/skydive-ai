import json
import pytest
import torch
from model.diagnostics import inspect_model, require_finite_loss, validate_jsonl_dataset
from model.network import ModelConfig, SkydiveLanguageModel


def test_inspect_model_reports_parameter_count():
    model = SkydiveLanguageModel(ModelConfig(context_length=8, width=16, layers=1, heads=2, dropout=0.0))
    report = inspect_model(model)
    assert report["parameter_count"] > 0
    assert report["healthy"] is True


def test_inspect_model_detects_non_finite_gradient():
    model = torch.nn.Linear(2, 1)
    model(torch.ones(1, 2)).sum().backward()
    model.weight.grad[0, 0] = float("nan")
    report = inspect_model(model)
    assert report["healthy"] is False
    assert report["non_finite_gradients"] > 0


def test_require_finite_loss_rejects_nan():
    with pytest.raises(FloatingPointError):
        require_finite_loss(torch.tensor(float("nan")))


def test_validate_jsonl_dataset(tmp_path):
    path = tmp_path / "data.jsonl"
    path.write_text(json.dumps({"text": "hello"}) + "\\n", encoding="utf-8")
    report = validate_jsonl_dataset(path)
    assert report["healthy"] is True
    assert report["rows"] == 1
    assert report["characters"] == 5


def test_validate_jsonl_dataset_reports_bad_row(tmp_path):
    path = tmp_path / "bad.jsonl"
    path.write_text('{"unexpected": true}\\n', encoding="utf-8")
    report = validate_jsonl_dataset(path)
    assert report["healthy"] is False
    assert report["errors"]
