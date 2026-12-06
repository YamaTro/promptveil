import { describe, expect, it } from 'vitest'
import { isIpAddress, isLuhnCard, isPhoneNumber, isTokenUrl } from '../validators'

describe('validators', () => {
  it.each(['4242 4242 4242 4242', '3782-822463-10005', '4111111111111111'])('validates card %s', value => {
    expect(isLuhnCard(value)).toBe(true)
  })

  it.each(['4242 4242 4242 4243', '0000000000000000', '12345', '4242a424242424242'])('rejects card %s', value => {
    expect(isLuhnCard(value)).toBe(false)
  })

  it.each(['+1 (415) 555-0100', '+81 90 1234 5678', '4155550100'])('validates phone %s', value => {
    expect(isPhoneNumber(value)).toBe(true)
  })

  it.each(['2026-12-04', '09:42', '127.0.0.1', '+0123456789'])('rejects phone %s', value => {
    expect(isPhoneNumber(value)).toBe(false)
  })

  it.each(['203.0.113.42', '2001:db8::1', '::ffff:192.0.2.1'])('validates IP %s', value => {
    expect(isIpAddress(value)).toBe(true)
  })

  it.each(['203.0.113.256', '1.2.03.4', '1::2::3', '12:30'])('rejects IP %s', value => {
    expect(isIpAddress(value)).toBe(false)
  })

  it.each([
    'https://example.com/?email=al@example.com&access_token=dummy',
    'https://example.com/#id_token=dummy',
    'https://user:pass@example.com/',
    'https://example.com/reset/0123456789ab',
    'https://example.com/?x-amz-signature=dummy',
  ])('identifies a credential in %s', value => {
    expect(isTokenUrl(value)).toBe(true)
  })

  it.each(['https://example.com/?token=', 'https://example.com/?email=al@example.com', 'broken'])('ignores %s', value => {
    expect(isTokenUrl(value)).toBe(false)
  })
})
