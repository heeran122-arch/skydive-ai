# Model architecture checks

The decoder-only model has unit coverage for:
- Forward-pass output dimensions and finite scalar next-token loss.
- Rejection of sequences longer than the configured context window.
- Backpropagation with finite gradients.
- Parameter-count changes when model dimensions change.

Run these checks with:
    python -m pytest -q tests/test_network.py tests/test_sampling.py

These tests verify basic tensor and gradient behavior only. They do not establish that the model has learned language, follows instructions, writes correct programs, or is safe for autonomous use. Those require separate held-out behavioral evaluations.
