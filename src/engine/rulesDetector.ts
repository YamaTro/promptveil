import { isHighEntropySecret } from './entropy'
import { mergeSpans, type EntityType, type Span } from './spanMerger'
import { isIpAddress, isLuhnCard, isPhoneNumber, isTokenUrl } from './validators'

const secretPrefixes = /(?<![\w-])(?:sk_(?:live|test)_[A-Za-z0-9]{12,}|rk_(?:live|test)_[A-Za-z0-9]{12,}|sk-(?:(?:proj|svcacct|admin|ant)-)?[A-Za-z0-9_-]{16,}|(?:AKIA|ASIA)[A-Z0-9]{16}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|xox[baprs]-[\w-]{12,}|AIza[A-Za-z0-9_-]{35})(?![\w-])/g
const jwt = /(?<![\w-])eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+(?![\w-])/g
const email = /(?<![\w.!#$%&'*+/=?^`{|}~-])[\w.!#$%&'*+/=?^`{|}~-]+@[a-z\d](?:[a-z\d-]*[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]*[a-z\d])?)*\.[a-z]{2,}(?![\w-])/gi
const card = /(?<![\w.])\d(?:[ -]?\d){12,18}(?![ -]?\d|[\w.])/g
const phone = /(?<![\w.+-])(?:\+\d{1,3}[ .-]?)?(?:\(\d{2,4}\)|\d{2,4})(?:[ .-]?\d{2,4}){1,4}(?![\w-]|\.\d)/g
const ipv4 = /(?<![\w.])\d{1,3}(?:\.\d{1,3}){3}(?!\w|\.\d)/g
const ipv6 = /(?<![\w:])(?:[a-f\d]{0,4}:){2,}(?:\d{1,3}(?:\.\d{1,3}){3}|[a-f\d]{0,4})(?![\w:]|\.\d)/gi
const urls = /\bhttps?:\/\/[^\s<>"'`\])}]+/gi
const labelledSecret = /\b(?:api[-_ ]?key|access[-_ ]?token|auth[-_ ]?token|client[-_ ]?secret|password|secret|token)\b["']?\s*[:=]\s*["'`]?(?<value>[\w+/=-]{12,})/gi
const entropyCandidate = /(?<![\w/+\-=])[\w/+\-]{24,}={0,2}(?![\w/+\-=])/g

const titleWord = String.raw`\p{Lu}[\p{Ll}\p{M}]+(?:[-’']\p{Lu}[\p{Ll}\p{M}]+)*`
const organization = new RegExp(
  String.raw`(?<![\p{L}\p{N}_])(?:${titleWord}[ \t]+){1,4}(?:Inc\b\.?|LLC\b|Ltd\b\.?|Corp\b\.?|Corporation\b|University\b|College\b|Group\b|Labs\b|Systems\b|Technologies\b|Foundation\b|Studio\b)`,
  'gu',
)
const personPair = new RegExp(
  String.raw`(?<![\p{L}\p{N}_.@/-])${titleWord}[ \t]+${titleWord}(?![\p{L}\p{N}_@/-])`,
  'gu',
)
const nameContext = new RegExp(
  String.raw`(?:(?:\b(?:name|employee|student|customer|contact|owner|from|to)\s*:[ \t]*)|(?:\b(?:Hi|Dear|Hello|I am|My name is|Spoke with)[ ,\t]+))(?<value>${titleWord}(?:[ \t]+${titleWord}){0,2})(?![\p{L}\p{N}_.@/-])`,
  'giu',
)
const nonNames = new Set([
  'api', 'assessment', 'billing', 'bug', 'case', 'card', 'checkout', 'college', 'customer',
  'dear', 'email', 'engineering', 'escalation', 'hello', 'hi', 'host', 'labs', 'manager',
  'note', 'office', 'on', 'owner', 'payment', 'performance', 'production', 'report',
  'school', 'student', 'support', 'systems', 'team', 'technologies', 'thanks', 'the',
  'ticket', 'university', 'urgent', 'write',
])

export function detectRules(text: string): Span[] {
  const candidates: Span[] = []

  function collect(
    type: EntityType,
    pattern: RegExp,
    valid: (value: string) => boolean = () => true,
  ) {
    for (const match of text.matchAll(pattern)) {
      const value = match.groups?.value ?? match[0]
      if (!valid(value)) continue
      const start = match.index + (match.groups?.value ? match[0].lastIndexOf(value) : 0)
      candidates.push({ start, end: start + value.length, type, source: 'rule' })
    }
  }

  collect('SECRET', secretPrefixes)
  collect('SECRET', labelledSecret, value => isHighEntropySecret(value, true))
  collect('SECRET', entropyCandidate, value => isHighEntropySecret(value))
  collect('JWT', jwt)
  collect('EMAIL', email)
  collect('CARD', card, isLuhnCard)
  collect('PHONE', phone, isPhoneNumber)
  collect('IP', ipv4, isIpAddress)
  collect('IP', ipv6, isIpAddress)
  for (const match of text.matchAll(urls)) {
    const value = match[0].replace(/[.,;!?:]+$/, '')
    if (isTokenUrl(value)) {
      candidates.push({ start: match.index, end: match.index + value.length, type: 'URL', source: 'rule' })
    }
  }
  collect('ORG', organization)
  collect('PERSON', nameContext, value => /^[\p{Lu}]/u.test(value) &&
    value.split(/\s+/).every(word => /^[\p{Lu}]/u.test(word) && !nonNames.has(word.toLowerCase())))
  collect('PERSON', personPair, value =>
    value.split(/\s+/).every(word => !nonNames.has(word.toLowerCase())))

  return mergeSpans(text.length, candidates)
}
