import { useState } from 'react'
import { rehydrate, type Vault } from '../engine/vault'

interface Props {
  canSimulate: boolean
  onSimulate: () => string
  vault: Vault
}

export function RehydratePanel({ canSimulate, onSimulate, vault }: Props) {
  const [reply, setReply] = useState('')
  const [restored, setRestored] = useState<ReturnType<typeof rehydrate>>()

  function updateReply(value: string) {
    setReply(value)
    setRestored(undefined)
  }

  return (
    <section className="panel rehydrate-panel" aria-labelledby="restore-heading">
      <div className="rehydrate-heading">
        <div>
          <h2 id="restore-heading">Restore an LLM reply</h2>
          <p>Paste a reply with placeholders or simulate one to try the round trip locally.</p>
        </div>
        <button className="secondary-button" type="button" disabled={!canSimulate} onClick={() => updateReply(onSimulate())}>
          Simulate LLM Reply
        </button>
      </div>
      <div className="rehydrate-grid grid gap-4 md:grid-cols-2">
        <div className="reply-column">
          <label htmlFor="llm-reply">LLM reply</label>
          <textarea
            id="llm-reply"
            className="reply-text editor-text"
            spellCheck={false}
            autoCorrect="off"
            autoCapitalize="off"
            autoComplete="off"
            placeholder="Paste a reply with [PERSON_1] or other placeholders…"
            value={reply}
            onChange={event => updateReply(event.target.value)}
          />
        </div>
        <div className="reply-column">
          <span id="restored-label">Restored reply</span>
          <pre className="reply-text editor-text" aria-labelledby="restored-label" tabIndex={restored ? 0 : undefined}>
            {restored?.text ?? <span className="placeholder">Restored values will appear here.</span>}
          </pre>
        </div>
      </div>
      <div className="restore-actions">
        <button className="primary-button" type="button" disabled={!reply.trim()} onClick={() => setRestored(rehydrate(reply, vault))}>
          Restore originals
        </button>
        <span className="restore-result" role="status">
          {restored && (restored.replacements === 0
            ? 'No matching placeholders in this session.'
            : `${restored.replacements} ${restored.replacements === 1 ? 'placeholder' : 'placeholders'} restored locally.`)}
        </span>
      </div>
    </section>
  )
}
