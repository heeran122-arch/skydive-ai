# Training data

The checked-in `train.jsonl` file is a tiny smoke-test corpus only. It is not sufficient to train a useful language model.

## Format

One JSON object per line. Use either:

- `{"text": "plain training text"}`
- `{"messages": [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]}`

## Dataset rules

- Use only text you created, public-domain material, or material whose license explicitly permits the intended model-training use.
- Keep a record of each source, author, license, acquisition date, and permitted uses before adding it.
- Do not include passwords, API keys, private conversations, personal records, or information collected without consent.
- Remove duplicates and low-quality or misleading material.
- Keep a separate validation and test split. Never evaluate only on training examples.
- Review examples for safety, accuracy, and representation before training.
- Do not assume that publicly viewable text is automatically licensed for model training.
