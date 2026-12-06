import { useEffect, useRef, useState } from 'react'
import type { MaskedPrompt } from '../engine/vault'

async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value)
    return
  } catch {
    const field = document.createElement('textarea')
    field.value = value
    field.className = 'clipboard-field'
    field.setAttribute('readonly', '')
    const active = document.activeElement
    document.body.append(field)
    try {
      field.select()
      if (!document.execCommand('copy')) throw new Error('Copy unavailable')
    } finally {
      field.remove()
      if (active instanceof HTMLElement) active.focus()
    }
  }
}

export function SanitizedOutput({ result }: { result: MaskedPrompt }) {
  const [copyStatus, setCopyStatus] = useState('')
  const timer = useRef<number | undefined>(undefined)
  const types = new Map(result.entities.filter(entity => entity.masked).map(({ alias, type }) => [alias, type]))
  const count = result.occurrences.filter(({ entity }) => entity.masked).length

  useEffect(() => {
    setCopyStatus('')
    return () => window.clearTimeout(timer.current)
  }, [result.text])

  async function copy() {
    window.clearTimeout(timer.current)
    try {
      await copyText(result.text)
      setCopyStatus('Copied')
    } catch {
      setCopyStatus('Select the text to copy it')
    }
    timer.current = window.setTimeout(() => setCopyStatus(''), 2200)
  }

  return (
    <section className="panel output-panel" aria-labelledby="masked-heading">
      <div className="panel-heading">
        <h2 id="masked-heading">Masked prompt</h2>
        <button className="primary-button" type="button" onClick={() => void copy()} disabled={!result.text.trim()}>
          {copyStatus === 'Copied' ? 'Copied' : 'Copy masked prompt'}
        </button>
      </div>
      <pre className="output-text editor-text" aria-label="Masked prompt text" tabIndex={result.text ? 0 : undefined}>
        {result.text ? result.text.split(/(\[[A-Z]+_\d+\])/g).map((part, index) =>
          types.has(part) ? <mark key={index} className={`entity-${types.get(part)}`}>{part}</mark> : part,
        ) : <span className="placeholder">Your masked prompt will appear here.</span>}
      </pre>
      <p className="panel-footer">
        {count} {count === 1 ? 'mention masked' : 'mentions masked'}
        <span className="copy-status" role="status">{copyStatus}</span>
      </p>
    </section>
  )
}
