import type { EntityType, Span } from './spanMerger'

type AliasType = EntityType | 'LITERAL'

interface VaultEntry {
  type: AliasType
  original: string
}

export type Vault = ReadonlyMap<string, VaultEntry>

export interface Entity {
  key: string
  type: EntityType
  alias: string
  count: number
  masked: boolean
}

export interface Occurrence extends Span {
  entity: Entity
}

export interface MaskedPrompt {
  text: string
  entities: Entity[]
  occurrences: Occurrence[]
  vault: Vault
}

const aliases = /\[[A-Z]+_\d+\]/g

export function entityKey(type: EntityType, original: string): string {
  return `${type}:${original}`
}

/** Apply sorted, disjoint spans. Keep previous mappings available for late replies. */
export function maskPrompt(
  text: string,
  spans: readonly Span[],
  previous: Vault = new Map(),
  kept: ReadonlySet<string> = new Set(),
): MaskedPrompt {
  const vault = new Map(previous)
  const reserved = new Set(Array.from(text.matchAll(aliases), match => match[0]))
  const reusable = new Map<string, string>()
  const counters = new Map<AliasType, number>()
  const byEntity = new Map<string, Entity>()
  const occurrences: Occurrence[] = []

  function remember(alias: string, type: AliasType, original: string) {
    if (!reserved.has(alias)) reusable.set(`${type}:${original}`, alias)
  }

  for (const [alias, { type, original }] of previous) remember(alias, type, original)

  function aliasFor(type: AliasType, original: string): string {
    const existing = reusable.get(`${type}:${original}`)
    if (existing) return existing

    let number = counters.get(type) ?? 0
    let alias: string
    do {
      alias = `[${type}_${++number}]`
    } while (vault.has(alias) || reserved.has(alias))

    counters.set(type, number)
    vault.set(alias, { type, original })
    remember(alias, type, original)
    return alias
  }

  // A pasted literal may happen to match an alias from an earlier draft.
  function preserveLiterals(value: string): string {
    return value.replace(aliases, alias => previous.has(alias) ? aliasFor('LITERAL', alias) : alias)
  }

  let cursor = 0
  const parts: string[] = []
  for (const span of spans) {
    const original = text.slice(span.start, span.end)
    const key = entityKey(span.type, original)
    let entity = byEntity.get(key)
    if (!entity) {
      entity = { key, type: span.type, alias: aliasFor(span.type, original), count: 0, masked: !kept.has(key) }
      byEntity.set(key, entity)
    }

    entity.count++
    occurrences.push({ ...span, entity })
    parts.push(preserveLiterals(text.slice(cursor, span.start)))
    parts.push(entity.masked ? entity.alias : preserveLiterals(original))
    cursor = span.end
  }
  parts.push(preserveLiterals(text.slice(cursor)))

  return { text: parts.join(''), entities: [...byEntity.values()], occurrences, vault }
}

export function rehydrate(reply: string, vault: Vault): { text: string; replacements: number } {
  let replacements = 0
  const text = reply.replace(aliases, alias => {
    const entry = vault.get(alias)
    if (!entry) return alias
    replacements++
    return entry.original
  })
  return { text, replacements }
}
