import { describe, expect, it } from 'vitest'
import { samples, simulateReply } from '../../data/samples'
import { detectRules } from '../rulesDetector'
import { entityKey, maskPrompt, rehydrate } from '../vault'

describe('in-memory vault', () => {
  const prompt = 'Kenji Tanaka spoke to Kenji Tanaka. Email: kenji@example.com'
  const rules = detectRules(prompt)

  it('reuses aliases by type and exact value, and restores repeated mentions', () => {
    const result = maskPrompt(prompt, rules)
    expect(result.text).toBe('[PERSON_1] spoke to [PERSON_1]. Email: [EMAIL_1]')
    expect(result.entities[0].count).toBe(2)
    expect(rehydrate(result.text, result.vault)).toEqual({ text: prompt, replacements: 3 })
  })

  it('lets one decision keep all occurrences of an entity', () => {
    const kept = new Set([entityKey('PERSON', 'Kenji Tanaka')])
    const result = maskPrompt(prompt, rules, undefined, kept)
    expect(result.text).toBe('Kenji Tanaka spoke to Kenji Tanaka. Email: [EMAIL_1]')
    expect(result.entities[0]).toMatchObject({ masked: false, count: 2 })
  })

  it('keeps old aliases usable, and handles alias-like literals without recursive restoration', () => {
    const first = maskPrompt(prompt, rules)
    const next = '[PERSON_1] is literal. Kenji Tanaka and Maya Patel.'
    const result = maskPrompt(next, detectRules(next), first.vault)
    expect(result.text).toBe('[LITERAL_1] is literal. [PERSON_2] and [PERSON_3].')
    expect(rehydrate(result.text, result.vault).text).toBe(next)
    expect(rehydrate(first.text, result.vault).text).toBe(prompt)
    expect(rehydrate('Remote [PERSON_99]', result.vault).replacements).toBe(0)
    expect(rehydrate(first.text, new Map()).text).toBe(first.text)
  })

  it('reserves existing alias-like input on a fresh run', () => {
    const input = '[PERSON_1] belongs to Kenji Tanaka'
    const result = maskPrompt(input, detectRules(input))
    expect(result.text).toBe('[PERSON_1] belongs to [PERSON_2]')
    expect(rehydrate(result.text, result.vault).text).toBe(input)
  })

  it.each(samples)('restores the exact simulated reply for $label', sample => {
    const result = maskPrompt(sample.prompt, detectRules(sample.prompt))
    const reply = simulateReply(sample.prompt, result)
    expect(reply).toMatch(/\[[A-Z]+_\d+\]/)
    expect(rehydrate(reply, result.vault).text).toBe(sample.reply(value => value))
  })
})
