# Coding curriculum for Skydive AI

## Scope

The first coding curriculum covers Python, Java, JavaScript, TypeScript, C, C++, C#, Go, Rust, Ruby, PHP, Swift, Kotlin, SQL, HTML, CSS, Bash, Lua, R, and Dart. This is a starting set, not literally every programming language. New languages should be added as separately labeled, reviewed examples.

## Dataset format

Each JSONL row contains a `text` field with a language label, task, reference solution, and end marker. Keep examples self-contained and avoid copying code from repositories unless the license explicitly allows model-training use.

## Training command

Run from the repository root after installing PyTorch:

```bash
python -m model.train --data data/coding_seed.jsonl --steps 200 --context 256 --width 128 --layers 4 --heads 4
```

The seed set is a pipeline starter only. It is intentionally tiny and cannot teach reliable programming. A real coding model needs a very large, diverse, legally licensed dataset, code-specific evaluation, and execution-based tests.

## Required quality gates

1. Split by source/project into train, validation, and test sets to reduce leakage.
2. Parse and compile examples with the appropriate language toolchain where possible.
3. Test generated programs against hidden unit tests and task-specific expected behavior.
4. Measure syntax validity, functional pass rate, security, and explanation quality per language.
5. Reject examples with secrets, personal data, malicious payloads, or unclear rights.
6. Never claim a language is supported just because its name appears in training data.
