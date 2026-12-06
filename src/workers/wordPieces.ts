import type { EntityType, Span } from '../engine/spanMerger'

const types: Partial<Record<string, EntityType>> = { PER: 'PERSON', ORG: 'ORG', LOC: 'LOCATION' }

export interface TokenPrediction {
  index: number
  entity: string
  score: number
}

const whitespace = /[\s\p{Cc}\p{Cf}]+/uy
const unknownPiece = /[\p{Script=Han}]|[\p{L}\p{N}\p{M}]+|[^\s]/uy

/** Transformers.js v3 reports token indices. Align the original WordPieces before grouping BIO tags. */
export function wordPieceSpans(
  text: string,
  pieces: readonly string[],
  predictions: readonly TokenPrediction[],
  offset: number,
): Span[] {
  const byIndex = new Map(predictions.map(prediction => [prediction.index, prediction]))
  const spans: Span[] = []
  let cursor = 0
  let active: Span | undefined

  for (let index = 1; index < pieces.length - 1; index++) {
    const piece = pieces[index]
    whitespace.lastIndex = cursor
    cursor += whitespace.exec(text)?.[0].length ?? 0

    if (piece === '[UNK]') {
      unknownPiece.lastIndex = cursor
      cursor += unknownPiece.exec(text)?.[0].length ?? 0
      active = undefined
      continue
    }

    const continuation = piece.startsWith('##')
    const value = continuation ? piece.slice(2) : piece
    // An unalignable tokenizer-normalized chunk can still use Layer 1.
    if (!text.startsWith(value, cursor)) break

    const start = cursor + offset
    cursor += value.length
    const end = cursor + offset
    const prediction = byIndex.get(index)
    const [tag, category] = prediction?.entity.split('-') ?? []
    const type = types[category]

    // Complete a WordPiece even if its trailing subtoken got an O label.
    if (continuation && active?.end === start) {
      active.end = end
    } else if (type && prediction && prediction.score >= 0.6) {
      if (active?.type === type && tag === 'I') {
        active.end = end
      } else {
        active = { start, end, type, source: 'neural' }
        spans.push(active)
      }
    } else {
      active = undefined
    }
  }
  return spans
}

/** Keep samples below BERT's 512-token window even for punctuation-heavy code. */
export function* textChunks(text: string): Generator<{ text: string; offset: number }> {
  const limit = 380
  let start = 0
  while (start < text.length) {
    let end = Math.min(start + limit, text.length)
    if (end < text.length) {
      const window = text.slice(start, end)
      const boundary = Math.max(window.lastIndexOf('\n'), window.lastIndexOf(' '), window.lastIndexOf('\t'))
      if (boundary > limit / 2) end = start + boundary + 1
      else if (/[\uD800-\uDBFF]/.test(text[end - 1])) end--
    }
    yield { text: text.slice(start, end), offset: start }
    start = end
  }
}
