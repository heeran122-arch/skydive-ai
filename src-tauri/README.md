# Native desktop shell

This is the initial Tauri 2 shell for Windows and macOS. It intentionally exposes no filesystem, shell, screen-capture, or input-control commands yet.

## Prerequisites

- Node.js 20+
- Rust stable toolchain
- Tauri platform prerequisites for your operating system

## Run locally

```bash
npm install
npm run desktop:dev
```

## Build a local installer

```bash
npm run desktop:build
```

Builds must be run and verified on supported operating systems. Signing and notarization are separate release steps. Do not distribute unsigned builds as trusted installers.
