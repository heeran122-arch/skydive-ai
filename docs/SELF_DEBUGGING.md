# Skydive AI self-debugging system

## Goal
Skydive should diagnose problems in its own training pipeline and in code it helps create. Self-debugging is a repeatable engineering loop, not unrestricted self-modification.

## Diagnostic loop
1. Observe the exact error, command, environment, and relevant logs.
2. Reproduce it with a minimal failing test.
3. Localize it with syntax checks, unit tests, type checks, compilers, and linters.
4. Explain the likely cause and separate evidence from guesses.
5. Propose a small patch with a readable diff.
6. Rerun the original failing test and the full regression suite.
7. Ask before consequential changes, deleting data, changing system settings, or publishing.
8. Record the error, patch, test result, and rollback point.

## What exists now
The model/diagnostics.py module validates JSONL training records, inspects parameter and gradient health, and rejects non-finite loss values before optimizer updates. These checks detect measurable failures; they are not an autonomous coding agent.

The current randomly initialized model is too small and untrained to reliably interpret arbitrary stack traces or author correct repairs.

## Language debugging matrix
The first curriculum targets Python, Java, JavaScript, TypeScript, C, C++, C#, Go, Rust, Ruby, PHP, Swift, Kotlin, SQL, HTML, CSS, Bash, Lua, R, and Dart. A language is only marked validated after syntax/compiler checks and behavioral tests pass in a controlled environment. Detect installed toolchains instead of assuming they exist.

## Safe execution boundary
Never run model-generated code directly on the user's host with unrestricted permissions. Use a disposable, resource-limited sandbox with no network by default, a temporary working directory, CPU/memory/process/time limits, read-only project inputs, and no access to credentials or personal files. Ask before installing packages or changing the host.

The model may suggest patches, but it must not silently rewrite its own source, disable tests, alter safety checks, or approve its own privileged actions.

## Acceptance tests
- Reproduce a failing test before proposing a patch.
- Review every patch as a diff.
- Confirm the exact failing test passes after the patch.
- Rerun the full regression suite.
- Report checks that could not run as "not run", never "passed".
- Keep every automated change reversible.
