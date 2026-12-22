"""Self-diagnostics for Skydive's training and model health."""
from __future__ import annotations
import json
from pathlib import Path
import torch
from torch import nn


def inspect_model(model: nn.Module) -> dict[str, object]:
    """Report parameter/gradient health without changing model state."""
    parameters = list(model.parameters())
    total = sum(p.numel() for p in parameters)
    bad_parameters = sum(int((~torch.isfinite(p.detach())).sum().item()) for p in parameters)
    gradients = [p.grad for p in parameters if p.grad is not None]
    bad_gradients = sum(int((~torch.isfinite(g.detach())).sum().item()) for g in gradients)
    norm = None
    if gradients:
        norm = sum(float((g.detach().float() ** 2).sum().item()) for g in gradients) ** 0.5
    issues = []
    if total == 0:
        issues.append("Model has no parameters.")
    if bad_parameters:
        issues.append(f"Found {bad_parameters} non-finite parameter values.")
    if bad_gradients:
        issues.append(f"Found {bad_gradients} non-finite gradient values.")
    if not gradients:
        issues.append("No gradients are present; run backward() first.")
    return {
        "healthy": total > 0 and bad_parameters == 0 and bad_gradients == 0,
        "parameter_count": total,
        "non_finite_parameters": bad_parameters,
        "gradient_count": len(gradients),
        "non_finite_gradients": bad_gradients,
        "gradient_norm": norm,
        "issues": issues,
    }


def validate_jsonl_dataset(path: Path) -> dict[str, object]:
    """Validate JSONL records used by Skydive's local training pipeline."""
    rows = 0
    characters = 0
    errors = []
    for line_number, line in enumerate(path.read_text(encoding="utf-8").splitlines(), 1):
        if not line.strip():
            continue
        try:
            item = json.loads(line)
        except json.JSONDecodeError as exc:
            errors.append(f"Line {line_number}: invalid JSON ({exc.msg}).")
            continue
        valid_text = isinstance(item, dict) and isinstance(item.get("text"), str)
        valid_messages = (
            isinstance(item, dict) and isinstance(item.get("messages"), list)
            and all(isinstance(m, dict) and isinstance(m.get("content"), str) for m in item["messages"])
        )
        if not (valid_text or valid_messages):
            errors.append(f"Line {line_number}: expected text or a valid messages array.")
            continue
        rows += 1
        characters += len(item["text"]) if valid_text else sum(len(m["content"]) for m in item["messages"])
    if rows == 0 and not errors:
        errors.append("Dataset contains no usable records.")
    return {"healthy": not errors, "rows": rows, "characters": characters, "errors": errors}


def require_finite_loss(loss: torch.Tensor) -> None:
    """Stop a training step before a non-finite loss reaches the optimizer."""
    if loss.numel() != 1 or not torch.isfinite(loss).all().item():
        raise FloatingPointError("Training loss is not a finite scalar.")
