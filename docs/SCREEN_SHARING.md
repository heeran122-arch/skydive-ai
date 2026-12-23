# Screen understanding, OCR, and code review

## Implemented

- User-initiated screen/window selection with `getDisplayMedia`.
- Manual still screenshot capture. No background recording or audio capture.
- Local OCR using Tesseract.js to recognize visible English text.
- Basic pattern detection for common Python, JavaScript, TypeScript, import, build, and test error messages.
- A code-file review editor that loads a user-selected text file into the app and lets the user export an edited copy.

## Important limits

OCR is not full AI vision. It can read text and flag known error patterns, but it does not yet understand the meaning of arbitrary images, app layouts, or code context. Error flags are suggestions, not diagnoses.

Tesseract.js performs recognition in the app, but its worker and English language data may be downloaded from its configured CDN on first use. This is not a hosted AI inference API. A later packaging step should bundle these assets locally for offline use.

The code editor currently works on a selected file copy. It does not overwrite the original file. Direct filesystem editing, AI-generated patches, native file access, and automatic test/repair integration are not enabled. The user must review exported files before replacing originals.

## Privacy and lifecycle

Capture starts only after a direct user click and source selection. The active stream stops when the user presses Stop, when the shared source ends, or when the component unmounts. The screenshot and OCR text stay in component memory and are cleared when sharing stops or the component is closed. No screen capture is sent to a model.
