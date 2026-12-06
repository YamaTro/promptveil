import type { Span } from '../engine/spanMerger'
import type { NerRequest, NerResponse } from './protocol'
import { textChunks, wordPieceSpans, type TokenPrediction } from './wordPieces'

interface NerClassifier {
  (text: string, options: { ignore_labels: string[] }): Promise<TokenPrediction[]>
  tokenizer: { tokenize(text: string, options: { add_special_tokens: boolean }): string[] }
}

interface Transformers {
  env: {
    allowLocalModels: boolean
    useBrowserCache: boolean
    backends: { onnx: { wasm: { numThreads: number; proxy: boolean } } }
  }
  pipeline(
    task: 'token-classification',
    model: string,
    options: { device: 'wasm'; dtype: 'q8' },
  ): Promise<NerClassifier>
}

const scope = self as unknown as DedicatedWorkerGlobalScope
const send = (message: NerResponse) => scope.postMessage(message)

let classifier: NerClassifier | undefined
let loading = false
let scanning = false
let pending: Extract<NerRequest, { type: 'scan' }> | undefined

async function load() {
  if (loading || classifier) return
  loading = true
  try {
    // Use the published browser build so the optional runtime stays out of the app bundle.
    const runtime = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.8.1'
    const { env, pipeline }: Transformers = await import(/* @vite-ignore */ runtime)
    env.backends.onnx.wasm.numThreads = 1
    env.backends.onnx.wasm.proxy = false
    env.allowLocalModels = false
    env.useBrowserCache = true
    classifier = await pipeline('token-classification', 'Xenova/bert-base-NER', {
      device: 'wasm',
      dtype: 'q8',
    })
    send({ type: 'ready' })
  } catch {
    send({ type: 'fallback' })
  } finally {
    loading = false
  }
}

async function scan() {
  if (scanning || !classifier) return
  scanning = true

  try {
    while (pending) {
      const { id, text } = pending
      pending = undefined
      const spans: Span[] = []

      for (const chunk of textChunks(text)) {
        if (!chunk.text.trim()) continue
        const predictions = await classifier(chunk.text, { ignore_labels: [] })
        const pieces = classifier.tokenizer.tokenize(chunk.text, { add_special_tokens: true })
        spans.push(...wordPieceSpans(chunk.text, pieces, predictions, chunk.offset))
        if (pending) break
      }

      if (!pending) send({ type: 'result', id, spans })
    }
  } catch {
    pending = undefined
    send({ type: 'fallback' })
  } finally {
    scanning = false
  }
}

scope.addEventListener('message', ({ data }: MessageEvent<NerRequest>) => {
  if (data.type === 'load') void load()
  else {
    pending = data
    void scan()
  }
})
