# Native desktop shell

This is the initial Tauri 2 shell for Windows, macOS, and Linux. It intentionally exposes no filesystem, shell, screen-capture, or input-control commands yet.

## Prerequisites

- Node.js 20+
- Rust stable toolchain
- Tauri platform prerequisites for your operating system

On Ubuntu 24.04, install the Linux build dependencies before running the Rust build:

```bash
sudo apt-get update
sudo apt-get install --no-install-recommends -y \
  build-essential curl wget file pkg-config libssl-dev libxdo-dev \
  libgtk-3-dev libayatana-appindicator3-dev librsvg2-dev \
  libsoup-3.0-dev libwebkit2gtk-4.1-dev patchelf rpm
```

For other Linux distributions, use the matching Tauri v2 prerequisites.

## Run locally

```bash
npm install
npm run desktop:dev
```

## Build a local installer

```bash
npm run desktop:build
```

Linux builds create the package formats supported by Tauri's Linux bundler. Builds must be installed and smoke-tested on their target operating systems. Signing and notarization are separate release steps. Do not distribute unsigned builds as trusted installers.
