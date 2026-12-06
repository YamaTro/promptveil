import type { MaskedPrompt } from '../engine/vault'

const reporter = 'Kenji Tanaka'
const engineering = 'Aster Systems'
const stripe = 'sk_test_pvDemo9A2g7X4h8K3q5W6n'
const openai = 'sk-proj-pvDemoK4s9X7b3Q2n8Y6w1T5z'
const student = 'Maya Patel'
const advisor = 'Elena Rivera'
const college = 'Cedar College'
const customer = 'Amara Okafor'
const support = 'Juniper Labs'
const link = 'https://support.example.com/case/42?email=amara%40example.com&token=PvDemo8Q4k2Y5'
const card = '4242 4242 4242 4242'

interface Sample {
  id: string
  label: string
  prompt: string
  reply: (mention: (value: string, fallback: string) => string) => string
}

export const samples: Sample[] = [
  {
    id: 'bug',
    label: 'Production bug report',
    prompt: `Draft a triage plan for this production incident.

Reporter: ${reporter}
Team: ${engineering}
Contact: kenji.tanaka@example.com

Checkout started returning HTTP 500 at 09:42 UTC.
Host: 203.0.113.42
STRIPE_SECRET_KEY=${stripe}
OPENAI_API_KEY=${openai}

${reporter} can confirm whether the last deploy changed the payment configuration.`,
    reply: mention => `1. Ask ${mention(reporter, 'the reporter')} to compare the last deploy with the previous payment configuration.
2. Check errors from ${mention('203.0.113.42', 'the affected host')} for failed checkout requests.
3. Rotate ${mention(stripe, 'the Stripe key')} and ${mention(openai, 'the OpenAI key')} if either appeared in incident logs.`,
  },
  {
    id: 'student',
    label: 'Student / HR performance email',
    prompt: `Write a supportive follow-up about a student performance review.

Student: ${student}
Advisor: ${advisor}
Organization: ${college}
Email: maya.patel@example.edu
Phone: +1 (415) 555-0136

${student} has improved her research notes but missed two assignment deadlines. Invite her to agree on a timeline and offer a weekly check-in.`,
    reply: mention => `Hi ${mention(student, 'there')},

Your research notes have become clearer and more focused. Let's agree on a manageable timeline for the two outstanding assignments and set up a weekly check-in.

Best,
${mention(advisor, 'Your advisor')}
${mention(college, 'Student Services')}`,
  },
  {
    id: 'support',
    label: 'Customer support escalation',
    prompt: `Write an escalation note for the billing team at ${support}.

Customer: ${customer}
Email: amara@example.com
Callback: +1 (202) 555-0142
Card from test transaction: ${card}
Escalation link: ${link}

${customer} saw a duplicate charge after upgrading. Ask billing to review the test transaction and confirm who owns the follow-up.`,
    reply: mention => `Please review the duplicate charge reported by ${mention(customer, 'the customer')}. The test transaction used ${mention(card, 'the test card')}.

Open ${mention(link, 'the escalation link')} and confirm the billing owner before replying to ${mention('amara@example.com', 'the customer')}.`,
  },
]

export function simulateReply(prompt: string, masked: MaskedPrompt): string {
  const sample = samples.find(item => item.prompt === prompt)
  if (!sample) return `Here is the draft you shared:\n\n${masked.text}`

  return sample.reply((value, fallback) => {
    const match = masked.occurrences.find(({ start, end }) => prompt.slice(start, end) === value)
    if (!match) return fallback
    return match.entity.masked ? match.entity.alias : value
  })
}
