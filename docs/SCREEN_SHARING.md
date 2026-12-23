# Screen understanding, OCR, and local AI vision

## Screen capture and OCR

- User-initiated screen/window selection with `getDisplayMedia`.
- Manual still screenshot capture. No background recording or audio capture.
- Local OCR using Tesseract.js to recognize visible English text.
- Basic pattern detection for common Python, JavaScript, TypeScript, import, build, and test error messages.

## Full visual analysis

The Tauri desktop app now has a native Rust command that sends a captured still screenshot to an Ollama service on `127.0.0.1:11434`. The default vision-language model is `qwen2.5vl:3b`. It can describe visible UI, interpret screenshots, read code/error context, and suggest debugging steps. It does not execute commands or edit files.

Set up the local runtime:

1. Install Ollama from [ollama.com](https://ollama.com).
2. Start Ollama.
3. Download the model in a terminal:

   ```bash
   ollama pull qwen2.5vl:3b
   ```

4. Start the Skydive desktop app, open Screen sharing, select a screen/window, capture a screenshot, and press **Understand this screen with AI**.

This is local inference, not a hosted AI API. The model weights are downloaded separately and use local disk, memory, and compute. The first response may be slow while the model loads. The browser-only preview does not have the native Rust bridge, so full vision requires the Tauri desktop app and a running local Ollama service.

## Important limits

A model integration is not the same as a trained Skydive vision model. Qwen2.5-VL is an external open-weight model running locally. Skydive's from-scratch Transformer is still text-only and not trained to perform vision. The integration is an initial full-vision capability while the native multimodal model work remains separate.

Vision output can be wrong. Treat observations and suggested fixes as proposals. It does not automatically modify files, run shell commands, or control the computer.

## Code file editing

The code-file review editor loads a user-selected text file into the app and lets the user edit and export a copy. It does not overwrite the original. Direct in-place filesystem editing, AI-generated patches, native file access, and automatic test/repair integration are not enabled yet.

## Privacy and lifecycle

Capture starts only after a direct user click and source selection. The active stream stops when the user presses Stop, when the shared source ends, or when the component unmounts. Screenshots are sent only to the local Ollama service after the user presses the AI analysis button. They are not sent to a hosted AI provider by this integration.
