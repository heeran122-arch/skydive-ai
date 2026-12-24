# Local chat setup

Vexa's native desktop assistant can connect to Ollama running on the same computer. The connection uses Ollama's local HTTP API at `127.0.0.1:11434`; it does not send chat messages to a hosted AI provider.

## Install the chat model

1. Install Ollama for your operating system.
2. Start Ollama.
3. Open a terminal and run:

```bash
ollama pull qwen2.5:3b
```

4. Open the Vexa desktop app and visit Assistant. Vexa checks whether Ollama and the model are available.

The model can be changed in a future settings update. This first integration uses a fixed model identifier.

## Screen understanding

Screen understanding is a separate capability and uses a vision-language model:

```bash
ollama pull qwen2.5vl:3b
```

Choose a screen or application window yourself before analysis. Vexa does not capture the screen in the background.

## Boundaries

- This native local chat connection is not available on the static GitHub Pages website. A browser page cannot directly access an Ollama service running on a private computer.
- The chat model is a separate open-weight dependency. It is not Vexa's from-scratch research model and does not mean that Vexa has been trained.
- Vexa's own small Transformer remains an experimental research baseline. It must not be described as a capable assistant until it has a substantial, properly licensed dataset and passes meaningful evaluation.
- Chat history currently stays in the active app session. Cross-device sync and account sign-in are not implemented by this feature.
- No mouse or keyboard control is exposed by this integration. Consequential actions need a separately secured native permission and approval design.
