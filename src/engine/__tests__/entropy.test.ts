import { describe, expect, it } from 'vitest'
import { isHighEntropySecret, shannonEntropy } from '../entropy'

describe('Shannon entropy', () => {
  it('measures a uniform alphabet in bits per character', () => {
    expect(shannonEntropy('aabbccdd')).toBe(2)
    expect(shannonEntropy('🙂🙃')).toBe(1)
    expect(shannonEntropy('')).toBe(0)
    expect(shannonEntropy('aaaa')).toBe(0)
  })

  it('requires adequate length, diversity, and entropy', () => {
    expect(isHighEntropySecret('G7a3RkQzP9mX2vwH0f6cZ4Ln')).toBe(true)
    expect(isHighEntropySecret('aaaaaaaaaaAAAAAAAAAA1111')).toBe(false)
    expect(isHighEntropySecret('abcdefghijklmnopqrstuvwx')).toBe(false)
    expect(isHighEntropySecret('a9cf1b50e087', true)).toBe(true)
    expect(isHighEntropySecret('a9cf1b50e087')).toBe(false)
    expect(isHighEntropySecret('spaces are not tokens', true)).toBe(false)
  })
})
