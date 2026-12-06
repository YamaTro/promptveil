import { useRef, type ReactNode } from 'react'
import type { Occurrence } from '../engine/vault'

interface Props {
  prompt: string
  occurrences: readonly Occurrence[]
  onChange: (prompt: string) => void
}

export function HighlightEditor({ prompt, occurrences, onChange }: Props) {
  const mirror = useRef<HTMLDivElement>(null)
  const pieces: ReactNode[] = []
  let cursor = 0
  for (const { start, end, type, entity } of occurrences) {
    pieces.push(prompt.slice(cursor, start))
    pieces.push(
      <mark key={start} className={`entity-${type} ${entity.masked ? '' : 'kept-mark'}`}>
        {prompt.slice(start, end)}
      </mark>,
    )
    cursor = end
  }
  pieces.push(prompt.slice(cursor))

  return (
    <section className="panel">
      <div className="panel-heading">
        <h2><label htmlFor="original-prompt">Original prompt</label></h2>
        <button className="text-button" type="button" onClick={() => onChange('')} disabled={!prompt}>Clear</button>
      </div>
      <div className="editor-frame">
        <div className="editor-mirror editor-text" ref={mirror} aria-hidden="true">
          {pieces}{'\n'}
        </div>
        <textarea
          id="original-prompt"
          className="editor-input editor-text"
          autoComplete="off"
          spellCheck={false}
          autoCorrect="off"
          autoCapitalize="off"
          placeholder="Paste plain text, Markdown, or code…"
          value={prompt}
          onChange={event => onChange(event.target.value)}
          onScroll={({ currentTarget }) => {
            if (!mirror.current) return
            mirror.current.scrollTop = currentTarget.scrollTop
            mirror.current.scrollLeft = currentTarget.scrollLeft
          }}
        />
      </div>
      <p className="panel-footer">{prompt.length.toLocaleString()} characters</p>
    </section>
  )
}
