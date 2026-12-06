export function isLuhnCard(value: string): boolean {
  const digits = value.replace(/[ -]/g, '')
  if (!/^\d{13,19}$/.test(digits) || /^(\d)\1+$/.test(digits)) return false

  let sum = 0
  for (let index = 0; index < digits.length; index++) {
    const digit = Number(digits[digits.length - 1 - index])
    const weighted = index % 2 === 0 ? digit : digit * 2
    sum += weighted > 9 ? weighted - 9 : weighted
  }
  return sum % 10 === 0
}

export function isPhoneNumber(value: string): boolean {
  if (!/^\+?[\d(). -]+$/.test(value) || /^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const digits = value.replace(/\D/g, '')
  if (/^(\d)\1+$/.test(digits)) return false
  if (value.startsWith('+')) return /^[1-9]\d{7,14}$/.test(digits)
  if (/^\d+$/.test(value)) return digits.length === 10
  return digits.length >= 10 && digits.length <= 15
}

export function isIpAddress(value: string): boolean {
  if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(value)) {
    return value.split('.').every(part => String(Number(part)) === part && Number(part) <= 255)
  }

  if (!value.includes(':') || !/^[a-f\d:.]+$/i.test(value)) return false
  try {
    return new URL(`http://[${value}]/`).hostname.startsWith('[')
  } catch {
    return false
  }
}

const credentialName = /^(?:access[-_]?token|api[-_]?key|auth(?:orization|[-_]?token)?|client[-_]?secret|code|credential|id[-_]?token|jwt|key|pass(?:word|wd)?|refresh[-_]?token|reset[-_]?token|secret|session(?:[-_]?id)?|sig(?:nature)?|token|x-amz-(?:credential|signature|security-token))$/i

export function isTokenUrl(value: string): boolean {
  try {
    const url = new URL(value)
    if (url.protocol !== 'http:' && url.protocol !== 'https:') return false
    if (url.username || url.password) return true

    const fragment = new URLSearchParams(url.hash.slice(1).split('?').at(-1))
    for (const [name, parameter] of [...url.searchParams, ...fragment]) {
      if (parameter && credentialName.test(name)) return true
    }

    const segments = url.pathname.split('/').map(decodeURIComponent)
    return segments.some((segment, index) =>
      /^(?:reset|verify|invite|token|magic-link)$/i.test(segment) &&
      /^[\w.-]{12,}$/.test(segments[index + 1] ?? ''),
    )
  } catch {
    return false
  }
}
