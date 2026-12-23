# Install Skydive AI

Skydive has two distribution paths: native desktop installers and an installable browser app.

## Chrome and Chromebook

The web app is configured as a Progressive Web App (PWA).

1. In the repository, open **Settings → Pages** and set **Build and deployment → Source** to **GitHub Actions**. The workflow cannot enable Pages itself because GitHub blocks the repository token from creating the Pages site.
2. The deployment workflow then publishes the PWA on pushes to the main branch. The expected site address is https://heeran122-arch.github.io/skydive-ai/ once deployment succeeds.
3. Open the site in current Google Chrome.
4. Use the **Install app** button when Chrome offers it, or use Chrome's **Install page as app** option from the browser menu.
5. On Chromebook, the installed app appears in the launcher and opens in its own window.

The PWA uses a web manifest, app icon, service worker, and a small offline app shell. A first visit still requires an internet connection so the app files can be downloaded. Updates are delivered by the website and service worker.

### Browser feature limits

The PWA does not include the Tauri native Rust bridge. The current local Ollama screenshot-analysis command therefore works only in the native desktop build. Screen capture and local OCR depend on browser permissions and browser support. Native file access, command execution, and computer control are not exposed to the PWA.

## Windows, macOS, and Linux

The Tauri desktop validation workflow builds native packages on Windows, macOS, and Ubuntu 24.04. Successful workflow runs upload the generated packages as temporary workflow artifacts. The desktop release workflow can build draft release packages when a version tag such as v0.4.0 is pushed.

Linux packaging requires the Tauri v2 system libraries, including WebKitGTK 4.1. On Ubuntu 24.04, the required build packages are listed in `src-tauri/README.md`. Other distributions need their matching Tauri prerequisites.

Unsigned builds may show Windows SmartScreen or macOS Gatekeeper warnings. Public distribution should add platform code signing and notarization credentials before presenting the installers as trusted releases.

## Build locally

```bash
npm install
npm run build
npm run desktop:build
```

The desktop build requires the platform's Tauri prerequisites and Rust toolchain. See the Tauri v2 prerequisites for the operating system being used.

## Current status

The PWA manifest, install prompt, service worker, and release workflow are repository configuration. The native packaging workflow must pass on all three platforms and the artifacts must be installed and manually smoke-tested before installers can be called production-ready. Builds are not code-signed or notarized yet.
