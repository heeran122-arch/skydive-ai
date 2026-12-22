# Skydive AI

Skydive AI is a user-controlled desktop assistant for Windows and macOS.

## Project status

**Early prototype.** The repository contains a React/TypeScript interface, a minimal Tauri 2 desktop shell, an initial approval-policy module, and native commands that save or remove an OpenRouter key using the operating system credential vault. The desktop app now has an initial OpenRouter chat request path. It retrieves the API key from the OS credential vault in Rust and sends Chat Completions requests from the native layer. The model is set to `openrouter/free`. The app still does not capture the screen or control the computer, and the AI path has not yet been verified by a successful Windows/macOS build and live request. The approval module is a prototype, not yet a native security boundary.

## Architecture

- **UI:** React + TypeScript + Vite.
- **Desktop host:** Tauri 2 with a Rust host for Windows and macOS.
- **AI provider:** OpenRouter Chat Completions, called from the Rust desktop layer using the OS credential vault. API keys never enter browser code or Git.
- **Permissions:** explicit OS permission for screen capture and any future input control.
- **Action safety:** read-only by default. Consequential actions require an exact, fresh approval.

## Non-negotiable safety rules

1. No hidden screen capture, stealth behavior, or background recording.
2. Screen understanding starts only after the user explicitly enables it and can be paused or stopped.
3. No sending messages, deleting files, purchases/payments, or submitting forms without a fresh approval for that exact action.
4. If the action changes after review, its approval is invalidated.
5. Denial, timeout, or cancellation performs no action.
6. No blanket approvals and no automatic startup or persistence.
7. The native host must independently validate approvals and prevent replay before any future action executes.

## Development

Requirements: Node.js 20+, npm, and the Rust stable toolchain. Tauri also requires platform-specific build prerequisites.

Install dependencies:

```bash
npm install
```

Run the web interface:

```bash
npm run dev
```

Run the desktop shell:

```bash
npm run desktop:dev
```

Run tests and build the web interface:

```bash
npm test
npm run build
```

Build a local desktop installer:

```bash
npm run desktop:build
```

Windows and macOS packages must be built and tested on their respective platforms. Signing and notarization are separate release steps.

## Secrets

Never commit API keys. In the Tauri desktop app, the OpenRouter key is passed to a Rust command and stored with the OS credential manager through the `keyring` crate. The key is not returned to the frontend. The browser preview cannot save credentials. Saving a key is not the same as connecting to OpenRouter; provider requests are not implemented yet. Never put secrets in frontend variables, browser bundles, logs, screenshots, or source control.

## Current milestones

- [x] Initial assistant interface
- [x] Demo-only approval preview
- [x] Initial approval policy and tests for denial, expiry, exact-payload matching, and replay
- [x] Minimal Tauri 2 desktop shell scaffold
- [x] GitHub Actions frontend test/build workflow
- [ ] Run and verify CI successfully
- [x] Add initial OS credential-vault save/check/delete commands for the OpenRouter key
- [x] Add a native OpenRouter Chat Completions request using the stored key
- [ ] Verify a live OpenRouter response in a built Windows/macOS desktop app
- [ ] Add permission-gated, read-only screen understanding
- [ ] Add a narrowly scoped action executor with native approval enforcement
- [ ] Package, sign, and test Windows and macOS builds
