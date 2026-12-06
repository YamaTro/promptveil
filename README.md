# PromptVeil

**Local-first reversible PII & secret firewall for AI prompts**

**Live demo:** https://yamatro.github.io/promptveil/

Try it in 15 seconds: open the demo, click a sample, review the masked output, then "Simulate LLM Reply" → "Restore originals".

PromptVeil masks sensitive details in emails, notes, logs, and code before you share them with a cloud AI assistant. Review what was detected, choose what to mask, and copy the sanitized prompt. Paste the AI's reply back into PromptVeil to restore the original values wherever the reply uses their placeholders.

## Architecture

- **Layer 1 — Deterministic engine.** Browser-local rules detect email addresses, phone numbers, API keys, and other common sensitive values as you type. This layer works offline and stays available if the neural layer fails to load.
- **Layer 2 — Optional ONNX named entity recognition (NER).** A Web Worker uses Transformers.js and ONNX Runtime Web to run the quantized `Xenova/bert-base-NER` model. It identifies people, organizations, and locations, and the app merges its detections with Layer 1 results. Enabling this layer may download runtime and model assets. Prompt text is processed in the browser.
- **In-memory vault.** The app maps placeholders such as `[PERSON_1]` to their original values so they can be restored in a reply. Reloading the page clears the vault.

## Screenshots

![Masked sample prompt with placeholders](docs/screenshots/masked-sample.png)
![Privacy Risk Score dropping after masking](docs/screenshots/risk-score.png)
![Restored LLM reply with original values](docs/screenshots/restore.png)

## Verify zero network leakage

Open the demo, open DevTools → Network, then type or load a sample and restore a reply. With Layer 1 only, no request carrying prompt text is sent: detection, masking, and restore all run in the browser. (Layer 2 is opt-in and only fetches model and runtime assets when you enable it.)

## Run locally

Use Node.js 22.12 or later.

```sh
npm install && npm run dev
```

## Tests

```sh
npm test
```

## AI-tools disclosure

OpenAI Codex CLI and AI planning assistance were used to scaffold code, tests, and documentation during the Dec 4-11 event window, with review and verification of all functionality.
