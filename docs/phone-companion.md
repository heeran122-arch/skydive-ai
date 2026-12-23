# Skydive AI: Windows + Phone Companion Plan

## Target
Windows is the first desktop host. The companion client must work in current iPhone and Android browsers and be installable as a PWA where supported. The existing Chromebook can open the same web client.

## Architecture
- Windows desktop app owns the local AI runtime and all computer/screen access.
- A dedicated companion bridge inside the Windows app exposes a small, authenticated API. It proxies approved operations to local services; it never exposes Ollama's port directly.
- The phone client is a control surface for chat, voice input/output, connection status, and user-approved requests.
- The companion does not silently capture the phone screen, microphone, or camera. Each permission is requested at the moment it is needed.
- No cloud AI, third-party relay, or remote account is required for the intended local-network mode.

## Pairing and transport requirements
- Pairing is initiated from the Windows app and confirmed by the user on both devices.
- Use a short-lived, single-use pairing code or QR payload, then issue a high-entropy device token.
- Require encrypted transport (HTTPS/WSS) and validate the paired device token on every request.
- Provide a visible connected-device list and a one-tap revoke/disconnect control in Windows.
- Bind the AI runtime to loopback only. Never expose `127.0.0.1:11434` or an unauthenticated model endpoint to the LAN.
- Do not fall back to plain HTTP, open CORS, hard-coded shared secrets, or a public relay if secure pairing fails.

## Platform behavior
- iPhone: chat and voice can be supported in the companion web app. iOS browser/PWA screen capture is restricted, so desktop screen understanding stays on Windows.
- Android: chat and voice are supported; screen sharing depends on browser and OS permission support and is not required for the first release.
- Chromebook: can open the same web companion, but is not the local AI host.

## Implementation phases
1. Windows host: add a dedicated bridge lifecycle, authenticated API, secure pairing, device revocation, and status reporting.
2. Web client: add a responsive companion route with connection state, chat, push-to-talk, and accessible controls.
3. Voice: send audio to Windows for local transcription/inference; do not silently rely on browser cloud speech recognition. Return generated audio or text for playback.
4. QA: test Windows firewall behavior, invalid/expired pairing, token revocation, reconnects, iPhone Safari, Android Chrome, and Chromebook Chrome.
5. Release: ship the Windows installer first; publish the companion web client over HTTPS only after the secure bridge is implemented and tested.

## Release gate
Do not label the companion as ready until encrypted pairing, authentication, revocation, local-only inference, and real-device tests pass. The current PWA foundation is not yet connected to the Windows Ollama runtime.
