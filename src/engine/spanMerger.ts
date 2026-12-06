export type EntityType =
  | 'SECRET' | 'CARD' | 'JWT' | 'EMAIL' | 'PHONE' | 'IP' | 'URL'
  | 'PERSON' | 'ORG' | 'LOCATION'

export interface Span {
  /** Zero-based UTF-16 offsets in the original prompt. The end is exclusive. */
  start: number
  end: number
  type: EntityType
  source: 'rule' | 'neural'
}

const priorities: Record<EntityType, number> = {
  URL: 100,
  JWT: 90,
  CARD: 85,
  EMAIL: 80,
  SECRET: 75,
  IP: 70,
  PHONE: 65,
  ORG: 12,
  PERSON: 11,
  LOCATION: 10,
}

function priority(span: Span): number {
  return priorities[span.type] + (span.source === 'neural' ? 20 : 0)
}

/** Keep higher-priority intervals first and return disjoint spans in text order. */
export function mergeSpans(textLength: number, ...layers: ReadonlyArray<readonly Span[]>): Span[] {
  const ranked = layers.flat().filter(({ start, end }) =>
    Number.isInteger(start) && Number.isInteger(end) && start >= 0 && end > start && end <= textLength,
  ).sort((a, b) =>
    priority(b) - priority(a) || (b.end - b.start) - (a.end - a.start) || a.start - b.start,
  )

  const accepted: Span[] = []
  for (const span of ranked) {
    let left = 0
    let right = accepted.length
    while (left < right) {
      const middle = Math.floor((left + right) / 2)
      if (accepted[middle].start < span.start) left = middle + 1
      else right = middle
    }
    if (accepted[left - 1]?.end > span.start || accepted[left]?.start < span.end) continue
    accepted.splice(left, 0, span)
  }
  return accepted
}
