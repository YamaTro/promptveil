import { describe, expect, it } from 'vitest'
import { mergeSpans, type Span } from '../spanMerger'

describe('priority interval merger', () => {
  const email: Span = { type: 'EMAIL', start: 4, end: 18, source: 'rule' }
  const url: Span = { type: 'URL', start: 2, end: 25, source: 'rule' }
  const person: Span = { type: 'PERSON', start: 18, end: 23, source: 'neural' }
  const adjacent: Span = { type: 'IP', start: 25, end: 36, source: 'rule' }

  it('keeps a private URL as one interval and allows adjacent matches', () => {
    expect(mergeSpans(40, [adjacent, email, url], [person])).toEqual([url, adjacent])
  })

  it('uses neural names over heuristics and keeps deterministic structured matches', () => {
    expect(mergeSpans(28, [email, { ...person, source: 'rule', end: 24 }], [person])).toEqual([email, person])
  })

  it('prefers longer spans at equal priority and filters invalid or duplicate offsets', () => {
    const longer = { ...person, end: 24 }
    expect(mergeSpans(28, [person, longer, longer, { ...person, start: -1 }, { ...person, end: 29 },
      { ...person, end: 18 }, { ...person, start: 18.5 }])).toEqual([longer])
  })
})
