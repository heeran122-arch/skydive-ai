# Local inference and sampling

Skydive's local generation command loads only a checkpoint produced by its own training code. It does not call a hosted model API or download pretrained weights.

Run:
    python -m model.generate --prompt "Write a Python function that adds two numbers" --tokens 120 --device auto

Sampling controls:
- --temperature: controls randomness, from 0.05 to 5.
- --top-k: limits each next-token choice to the highest-scoring K tokens; 0 disables this filter.
- --top-p: nucleus sampling threshold between 0 and 1.
- --device: auto-select CUDA, Apple MPS, or CPU, or choose one explicitly.

Generation is capped at 4,096 new tokens per invocation. Invalid or incompatible checkpoints are rejected rather than partially loaded. These safeguards do not make the model more capable.

The sampling tests cover output shape, deterministic top-k=1 behavior, invalid settings, and non-finite logits. Passing unit tests do not demonstrate language quality or code correctness.
