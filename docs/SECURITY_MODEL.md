# Security and action-approval model

## Current status

The repository contains a UI prototype, a minimal Tauri desktop host, a TypeScript approval-policy prototype, and initial Rust commands for storing/checking/removing the OpenRouter key through the operating system credential manager. The initial AI model request path is implemented: a Tauri command reads the OpenRouter key from the OS credential manager and calls the OpenRouter Chat Completions endpoint from Rust. The configured model is `openrouter/free`. This has not yet been verified with a successful desktop build and live request. There is no screen capture or computer-control capability. The approval code is not a security boundary until the same checks are enforced by the native desktop host.

## Action classes

- Read-only actions: may be proposed without a confirmation dialog, but screen access itself still requires a clear user permission and visible active state.
- Consequential actions: deleting files, sending messages or email, purchases/payments, and submitting forms. These always require a fresh, per-action confirmation.
- Unknown action types: blocked by default.

## Confirmation contract

Before a consequential action can run, show the user:
- the exact target (file/path, recipient, merchant/item, or destination);
- the exact content or operation;
- any amount or irreversible consequence;
- a clear approve and deny choice.

Approval expires after two minutes and is bound to a stable snapshot of the exact proposal. Any change to the target, content, or parameters invalidates the approval. A denial, timeout, cancellation, or app interruption performs no action. No blanket approvals.

## Required native-host enforcement

The future Windows/macOS native host must independently validate approvals immediately before performing an action. The renderer must not be trusted to authorize its own requests. The native host must maintain one-time nonce consumption, reject replay, and fail closed if approval state is missing or ambiguous.

## Privacy and control

- No hidden capture, stealth mode, or background recording.
- Screen capture begins only after OS permission and a clear in-app start action.
- Show a persistent capture indicator and a pause/stop control.
- No automatic startup or persistence.
- Emergency stop cancels queued work and prevents new actions.
- Store credentials only in the operating system secure credential store or trusted backend secret storage. The initial Tauri implementation uses the `keyring` crate and does not return the stored key to the webview. Never put API keys in frontend bundles, source control, logs, or screenshots. The key-save command does not validate the key with OpenRouter. The separate `ask_openrouter` command uses the saved key for a Chat Completions request and returns only the model's text response to the UI.

## Next engineering stages

1. Add tests for the policy layer (this repository includes an initial test suite).
2. Choose and implement the native desktop shell and secure IPC contract.
3. Implement OS permission prompts and visible screen-capture state.
4. Add a read-only vision workflow before any computer-control capability.
5. Add a narrow, allow-listed action API and enforce approval in native code.
6. Package, sign, and test Windows and macOS releases separately.
