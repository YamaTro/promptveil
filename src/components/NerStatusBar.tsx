import type { NerStatus } from '../workers/useLocalNer'

interface Props {
  status: NerStatus
  scanning: boolean
  onEnable: () => void
}

const descriptions: Record<NerStatus, string> = {
  off: 'Layer 1 scans with zero network requests. Layer 2 may download and cache model and runtime files. Prompt text stays on this device.',
  loading: 'Downloading or opening the cached ONNX model. Layer 1 remains active while it loads.',
  ready: 'Layer 1 rules and Layer 2 neural NER run on this device. Only model and runtime assets may be fetched or cached.',
  fallback: 'The local NER model is unavailable. Layer 1 continues to scan with zero network requests.',
}

export function NerStatusBar({ status, scanning, onEnable }: Props) {
  return (
    <section className={`status-bar status-${status}`} aria-label="Local detection status">
      <div className="status-description" role="status">
        <span className="status-dot" aria-hidden="true" />
        <div>
          <strong>
            {status === 'ready' ? (scanning ? 'Neural scan running' : 'Layers 1 and 2 active')
              : status === 'loading' ? 'Loading Local Neural NER'
              : status === 'fallback' ? 'Local Neural NER unavailable' : 'Layer 1 active'}
          </strong>
          <p>{descriptions[status]}</p>
        </div>
      </div>
      {status !== 'ready' && (
        <button className="secondary-button ner-button" type="button" disabled={status === 'loading'} onClick={onEnable}>
          {status === 'fallback' ? 'Retry Local Neural NER' : 'Enable Local Neural NER'}
        </button>
      )}
    </section>
  )
}
