import type { Span } from '../engine/spanMerger'

export type NerRequest =
  | { type: 'load' }
  | { type: 'scan'; id: number; text: string }

export type NerResponse =
  | { type: 'ready' }
  | { type: 'result'; id: number; spans: Span[] }
  | { type: 'fallback' }
