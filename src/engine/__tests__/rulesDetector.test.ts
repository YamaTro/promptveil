import { describe, expect, it } from 'vitest'
import { detectRules } from '../rulesDetector'
import { samples } from '../../data/samples'

function matches(text: string) {
  return detectRules(text).map(({ type, start, end }) => [type, text.slice(start, end)])
}

describe('deterministic detection', () => {
  it('finds prefix secrets, labelled entropy, unlabeled entropy, and JWTs', () => {
    const stripe = 'sk_test_demo1234567890'
    const openai = 'sk-proj-pvDemoK4s9X7b3Q2n8Y6w1T5z'
    const labelled = 'a9cf1b50e087'
    const unlabeled = 'G7a3RkQzP9mX2vwH0f6cZ4Ln'
    const jwt = 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJkZW1vIn0.c2ln'
    expect(matches(`${stripe}\n${openai}\nCLIENT_SECRET="${labelled}"\n${unlabeled}\n${jwt}`)).toEqual([
      ['SECRET', stripe], ['SECRET', openai], ['SECRET', labelled], ['SECRET', unlabeled], ['JWT', jwt],
    ])
  })

  it('prioritizes the complete token URL over an embedded email, IP, or key', () => {
    const url = 'https://203.0.113.2/?email=al@example.com&token=sk_test_demo1234567890'
    expect(matches(`😀 Open (${url}).\nEmail: al@example.com`)).toEqual([
      ['URL', url], ['EMAIL', 'al@example.com'],
    ])
  })

  it('recognizes card, phone, IPv4, IPv6, person, and organization spans', () => {
    expect(matches('Kenji Tanaka at Aster Systems\n+1 (415) 555-0100\n4242 4242 4242 4242\n203.0.113.42\n2001:db8::1')).toEqual([
      ['PERSON', 'Kenji Tanaka'], ['ORG', 'Aster Systems'], ['PHONE', '+1 (415) 555-0100'],
      ['CARD', '4242 4242 4242 4242'], ['IP', '203.0.113.42'], ['IP', '2001:db8::1'],
    ])
  })

  it('ignores ordinary prompt text and invalid cards and IPs', () => {
    expect(matches('Summarize the situation.\nProduction Bug Report\n2026-12-04\n999.0.0.1\n4242 4242 4242 4243')).toEqual([])
  })

  it('finds all sensitive values in the three sample prompts', () => {
    expect(samples.map(({ prompt }) => detectRules(prompt).map(span => span.type))).toEqual([
      ['PERSON', 'ORG', 'EMAIL', 'IP', 'SECRET', 'SECRET', 'PERSON'],
      ['PERSON', 'PERSON', 'ORG', 'EMAIL', 'PHONE', 'PERSON'],
      ['ORG', 'PERSON', 'EMAIL', 'PHONE', 'CARD', 'URL', 'PERSON'],
    ])
  })
})
