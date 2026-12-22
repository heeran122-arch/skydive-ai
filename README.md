# Skydive AI

Skydive AI is a user-controlled desktop assistant for Windows and macOS.

## Project status

**Early prototype.** The current repository contains the first web interface scaffold only. It does not yet connect to an AI model, capture the screen, or control the computer. Buttons in the preview are demonstrations and do not perform real-world actions.

## Planned architecture

- **UI:** React + TypeScript + Vite.
- **Desktop host:** a signed desktop companion for Windows and macOS (implementation to be selected and reviewed).
- **AI provider:** OpenRouter, called from a trusted local/backend layer. API keys must never be placed in browser code or committed to Git.
- **Permissions:** explicit OS permission for screen capture and input control.
- **Action safety:** read-only by default. Every consequential action must be shown with its exact details and approved individually before execution.

## Non-negotiable safety rules

1. No hidden screen capture, stealth behavior, or background recording.
2. Screen understanding starts only after the user explicitly enables it and can be paused or stopped.
3. No sending messages, deleting files, purchases/payments, or submitting forms without a fresh approval for that exact action.
4. If the action changes after review, its approval is invalidated.
5. Denial or cancellation performs no action.
6. No blanket approvals and no automatic startup or persistence.
7. Emergency stop must halt pending automation immediately.

## Development

Requirements: Node.js 20+ and npm.

```bash
npm install
npm run dev
```

Create a production web preview:

```bash
npm run build
npm run preview
```

## Secrets

Never commit API keys. A future desktop build should store provider credentials in the operating system's secure credential store. For local development, use an ignored environment file only on the trusted backend side, never a `VITE_*` variable.

## Roadmap

- [x] Initial interface scaffold and demo-only approval preview
- [ ] Add unit and integration tests for the approval gate
- [ ] Select and implement the Windows/macOS desktop shell
- [ ] Add secure credential storage and OpenRouter connectivity
- [ ] Add permission-gated screen understanding
- [ ] Add a narrowly scoped action executor with approval enforcement
- [ ] Package, sign, and test Windows and macOS builds
