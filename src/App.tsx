import { useEffect, useMemo, useReducer, useState } from 'react'
import { HighlightEditor } from './components/HighlightEditor'
import { NerStatusBar } from './components/NerStatusBar'
import { RehydratePanel } from './components/RehydratePanel'
import { SanitizedOutput } from './components/SanitizedOutput'
import { VaultPanel } from './components/VaultPanel'
import { samples, simulateReply } from './data/samples'
import { buildAudit } from './engine/riskScore'
import { detectRules } from './engine/rulesDetector'
import { mergeSpans, type Span } from './engine/spanMerger'
import { maskPrompt, type MaskedPrompt } from './engine/vault'
import { useLocalNer } from './workers/useLocalNer'

interface Draft {
  prompt: string
  rules: Span[]
  spans: Span[]
  kept: ReadonlySet<string>
  masked: MaskedPrompt
}

type Action =
  | { type: 'edit'; text: string }
  | { type: 'toggle'; key: string }
  | { type: 'neural'; text: string; spans: Span[] }

function newDraft(prompt: string, previous?: Draft): Draft {
  const spans = detectRules(prompt)
  const kept = previous?.kept ?? new Set<string>()
  return { prompt, rules: spans, spans, kept, masked: maskPrompt(prompt, spans, previous?.masked.vault, kept) }
}

function updateDraft(draft: Draft, action: Action): Draft {
  if (action.type === 'edit') return newDraft(action.text, draft)

  if (action.type === 'toggle') {
    const kept = new Set(draft.kept)
    if (kept.has(action.key)) kept.delete(action.key)
    else kept.add(action.key)
    return { ...draft, kept, masked: maskPrompt(draft.prompt, draft.spans, draft.masked.vault, kept) }
  }

  if (action.text !== draft.prompt) return draft
  const spans = mergeSpans(draft.prompt.length, draft.rules, action.spans)
  return { ...draft, spans, masked: maskPrompt(draft.prompt, spans, draft.masked.vault, draft.kept) }
}

export function App() {
  const [draft, dispatch] = useReducer(updateDraft, samples[0].prompt, newDraft)
  const [sampleRun, setSampleRun] = useState(0)
  const ner = useLocalNer(draft.prompt)
  const audit = useMemo(() => buildAudit(draft.masked), [draft.masked])

  useEffect(() => {
    if (ner.result) dispatch({ type: 'neural', ...ner.result })
  }, [ner.result])

  function exportAudit() {
    const blob = new Blob([JSON.stringify(audit, null, 2) + '\n'], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = 'promptveil-audit.json'
    anchor.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  return (
    <>
      <header className="masthead">
        <div className="page-width masthead-inner">
          <span className="brand"><span className="brand-symbol" aria-hidden="true" />PromptVeil</span>
          <span className="local-label"><span aria-hidden="true" />Browser-local</span>
        </div>
      </header>
      <main className="page-width">
        <div className="intro">
          <h1>Privacy workbench</h1>
          <p>Mask sensitive details before sharing a prompt. Restore them when the reply comes back.</p>
        </div>

        <NerStatusBar status={ner.status} scanning={ner.scanning} onEnable={ner.enable} />

        <div className="samples" role="group" aria-label="Sample prompts">
          <span>Try a sample</span>
          {samples.map(sample => (
            <button
              key={sample.id}
              className="sample-button"
              type="button"
              aria-pressed={draft.prompt === sample.prompt}
              onClick={() => {
                dispatch({ type: 'edit', text: sample.prompt })
                setSampleRun(run => run + 1)
              }}
            >
              {sample.label}
            </button>
          ))}
        </div>

        <div className="workspace grid gap-4">
          <div className="editor-grid grid min-w-0 gap-4 md:grid-cols-2">
            <HighlightEditor
              prompt={draft.prompt}
              occurrences={draft.masked.occurrences}
              onChange={text => dispatch({ type: 'edit', text })}
            />
            <SanitizedOutput result={draft.masked} />
          </div>
          <VaultPanel
            result={draft.masked}
            risk={audit.riskScore}
            remainingRisk={audit.remainingRiskScore}
            onToggle={key => dispatch({ type: 'toggle', key })}
            onExport={exportAudit}
          />
        </div>

        <RehydratePanel
          key={sampleRun}
          canSimulate={Boolean(draft.masked.text.trim())}
          onSimulate={() => simulateReply(draft.prompt, draft.masked)}
          vault={draft.masked.vault}
        />
      </main>
    </>
  )
}
