# Security and action-approval model

## Current status

Skydive is a local research prototype. The Tauri host is currently a minimal window shell, the React interface is a preview, and the model is a randomly initialized PyTorch Transformer. There is no hosted AI provider integration, no API-key storage command, no screen capture, and no computer-control executor.

The TypeScript approval policy is a prototype only. It does not authorize or execute native actions and must not be treated as a security boundary. The current UI's approval example is explicitly simulated.

## Action classes

- Read-only actions: may be proposed without a confirmation dialog, but screen access itself still requires clear OS permission and visible active state.
- Consequential actions: deleting files, sending messages or email, purchases/payments, and submitting forms. These must require a fresh, per-action confirmation.
- Unknown action types: blocked by default.

## Confirmation contract

Before a consequential action can run, show the user:
- the exact target (file/path, recipient, merchant/item, or destination);
- the exact content or operation;
- any amount or irreversible consequence;
- a clear approve and deny choice.

Approval expires after two minutes and is bound to a stable snapshot of the exact proposal. Any change to the target, content, or parameters invalidates the approval. A denial, timeout, cancellation, or app interruption performs no action. No blanket approvals.

## Required native-host enforcement

Before any real action executor is implemented, the Windows/macOS native host must independently validate approvals immediately before performing an action. The renderer must not be trusted to authorize its own requests. The native host must maintain one-time nonce consumption, reject replay, and fail closed if approval state is missing or ambiguous.

## Privacy and control

- No hidden capture, stealth mode, or background recording.
- Screen capture begins only after OS permission and a clear in-app start action.
- Show a persistent capture indicator and a pause/stop control.
- No automatic startup or persistence.
- Emergency stop cancels queued work and prevents new actions.
- Do not place credentials, API keys, or personal records in the repository, training data, repair patches, or test fixtures.
- The repair runner excludes common local credential files from its temporary copy. Review custom credential locations before running untrusted patches.
- The Docker sandbox has no network, a read-only workspace mount and container root, a non-root user, dropped capabilities, resource limits, and timeouts.

## Next engineering stages

1. Move approval enforcement into the native host before implementing real actions.
2. Add a narrow, allow-listed native IPC contract.
3. Implement OS permission prompts and visible screen-capture state.
4. Add a read-only vision workflow before any computer-control capability.
5. Add persistent one-time approval nonces and replay protection.
6. Package, sign, and test Windows and macOS releases separately.
