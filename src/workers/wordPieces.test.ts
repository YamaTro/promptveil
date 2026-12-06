import { expect, it } from 'vitest'
import { textChunks, wordPieceSpans } from './wordPieces'

it('aligns repeat mentions, WordPiece suffixes, and BIO locations at UTF-16 offsets', () => {
  const text = 'Kenji Kenji in New York'
  const pieces = ['[CLS]', 'Ken', '##ji', 'Ken', '##ji', 'in', 'New', 'York', '[SEP]']
  expect(wordPieceSpans(text, pieces, [
    { index: 1, entity: 'O', score: 0.9 },
    { index: 3, entity: 'B-PER', score: 0.9 },
    { index: 6, entity: 'B-LOC', score: 0.9 },
    { index: 7, entity: 'I-LOC', score: 0.9 },
  ], 3)).toEqual([
    { start: 9, end: 14, type: 'PERSON', source: 'neural' },
    { start: 18, end: 26, type: 'LOCATION', source: 'neural' },
  ])
})

it('keeps surrogate pairs and covers all text across model chunks', () => {
  const text = 'x'.repeat(379) + '😀' + ' tail '.repeat(180)
  const chunks = [...textChunks(text)]
  expect(chunks.map(chunk => chunk.text).join('')).toBe(text)
  expect(chunks[1].offset).toBe(379)
  expect(chunks.every(chunk => chunk.text.length <= 380)).toBe(true)
})
