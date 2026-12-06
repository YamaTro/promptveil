import type { EntityType } from './spanMerger'
import type { Entity, MaskedPrompt } from './vault'

const weights: Record<EntityType, number> = {
  SECRET: 38,
  JWT: 38,
  CARD: 35,
  URL: 30,
  EMAIL: 12,
  PHONE: 12,
  IP: 8,
  PERSON: 8,
  ORG: 6,
  LOCATION: 6,
}

export function riskScore(entities: ReadonlyArray<Pick<Entity, 'type'>>): number {
  return Math.min(100, entities.reduce((total, entity) => total + weights[entity.type], 0))
}

/** This schema is intentionally built from metadata only. */
export function buildAudit(result: MaskedPrompt) {
  const counts: Partial<Record<EntityType, { entities: number; masked: number; kept: number }>> = {}
  for (const { type } of result.entities) {
    counts[type] ??= { entities: 0, masked: 0, kept: 0 }
    counts[type].entities++
  }

  const spans = result.occurrences.map(({ start, end, type, source, entity }) => {
    const count = counts[type]!
    if (entity.masked) count.masked++
    else count.kept++
    return { start, end, type, source, masked: entity.masked }
  })

  return {
    version: 1,
    offsetUnit: 'UTF-16',
    riskScore: riskScore(result.entities),
    remainingRiskScore: riskScore(result.entities.filter(entity => !entity.masked)),
    counts,
    spans,
  }
}
