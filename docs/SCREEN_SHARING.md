# Screen sharing and screenshot capture

## Current milestone

The desktop UI includes a user-initiated screen capture workspace in `src/screen/ScreenCapture.tsx`.

1. The user presses **Choose screen or window**.
2. The operating-system/browser picker lets the user choose what to share.
3. The user presses **Capture screenshot** to create a still image preview.
4. The user can press **Stop sharing** at any time. Closing/stopping the selected source also clears the preview.

The app requests video frames only so it can create a still screenshot. Audio capture is disabled. It does not start on launch, record in the background, upload screenshots, or send them to an AI model.

## Important limitations

- This is a local capture and preview milestone, not a complete AI vision integration.
- OCR, screenshot-to-model input, code/error understanding, and debugging suggestions are not connected yet.
- Browser/WebView support for `getDisplayMedia` varies by operating system and runtime. If unavailable, the UI reports that screen capture is unsupported.
- No computer control is implemented by this feature.

## Privacy and lifecycle

Capture begins only after a direct user click and source selection. The active stream is stopped when the user presses Stop, when the shared source ends, or when the component unmounts. The screenshot preview is held in component memory only and is cleared when sharing stops or the component is closed.
