import { describe, expect, it } from 'vitest'
import { buildAudit, riskScore } from '../riskScore'
import { detectRules } from '../rulesDetector'
import { entityKey, maskPrompt } from '../vault'

describe('score and sanitized audit', () => {
  it('weights secrets more than contact data and clamps at 100', () => {
    expect(riskScore([])).toBe(0)
    expect(riskScore([{ type: 'SECRET' }])).toBeGreaterThan(riskScore([{ type: 'EMAIL' }]))
    expect(riskScore([{ type: 'SECRET' }, { type: 'JWT' }, { type: 'CARD' }])).toBe(100)
  })

  it('counts entities and occurrences and exports only permitted metadata', () => {
    const prompt = '😀 Kenji Tanaka and Kenji Tanaka. Email: kenji@example.com'
    const kept = new Set([entityKey('PERSON', 'Kenji Tanaka')])
    const result = maskPrompt(prompt, detectRules(prompt), undefined, kept)
    const audit = buildAudit(result)
    expect(audit).toEqual({
      version: 1,
      offsetUnit: 'UTF-16',
      riskScore: 20,
      remainingRiskScore: 8,
      counts: { PERSON: { entities: 1, masked: 0, kept: 2 }, EMAIL: { entities: 1, masked: 1, kept: 0 } },
      spans: [
        { type: 'PERSON', start: 3, end: 15, source: 'rule', masked: false },
        { type: 'PERSON', start: 20, end: 32, source: 'rule', masked: false },
        { type: 'EMAIL', start: 41, end: 58, source: 'rule', masked: true },
      ],
    })
    expect(JSON.stringify(audit)).not.toMatch(/Kenji|example\.com|\[EMAIL_1\]/)
  })
})
