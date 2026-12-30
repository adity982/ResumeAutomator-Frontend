export type Severity = 'high' | 'medium'
export interface Finding {
  id: string
  severity: Severity
  title: string
  why: string
  quote: string
}
export interface ScamResult {
  level: 'stop' | 'careful' | 'check' | 'clear'
  findings: Finding[]
}

interface Rule extends Omit<Finding, 'quote'> {
  match: RegExp
  unless?: RegExp
}

const AMOUNT = /(?:₹|\b(?:rs|inr)\b)\s*\d/i
const FEE =
  /\b(?:registration|security|processing|training|joining|application|verification|documentation|onboarding|laptop|kit|uniform|id card|gate ?pass|interview|medical|background check|refundable|caution)(?:\s+\w+){0,2}\s+(?:fees?|charges?|deposits?|payments?)\b|\bfees? of\b|\brefundable (?:amount|deposit|fees?)\b/i
const PAY_REQUEST = /\b(?:pay|send|transfer|deposit|remit)\b.{0,60}(?:₹|\b(?:rs|inr)\b)\s*\d/i
const PAY_TO_YOU =
  /\b(?:salary|stipend|ctc|lpa|per (?:month|annum|year)|you(?:'ll| will)? (?:receive|earn|get)|we (?:will )?(?:pay|deposit|transfer|send))\b/i
const DENIES_FEE =
  /\b(?:no|never|not|zero|without|don'?t|doesn'?t|free of)\b(?:\W+\w+){0,7}?\W+(?:fees?|deposits?|charges?|charged?|payments?|pay|money)\b/i
const DENIES = /\b(?:never|not|don'?t|won'?t|nobody|no one)\b/i

// Order is the order shown. Each rule reads one sentence at a time so it can quote it.
const rules: Rule[] = [
  {
    id: 'task',
    severity: 'high',
    title: 'Pays for small online tasks',
    why: 'Task scams pay a little at first, then ask for larger deposits to “unlock” your earnings.',
    match:
      /\bprepaid tasks?\b|\b(?:like|liking|subscribe|rate|rating|review|reviewing)\b.{0,40}\b(?:youtube|videos?|hotels?|google maps|products?|channels?)\b.{0,80}\b(?:earn|paid|pay|₹|rs|inr)\b|\bearn\b.{0,30}(?:₹|\b(?:rs|inr)\b)?\s*[\d,]+.{0,20}\b(?:daily|per day|a day|per task)\b/i,
  },
  {
    id: 'secret',
    severity: 'high',
    title: 'Asks for a code, PIN or card detail',
    why: 'No recruiter needs these. They give access to your money.',
    match: /\b(?:otp|cvv|upi pin|atm pin|net ?banking password|(?:debit|credit) card (?:number|details))\b/i,
    unless: DENIES,
  },
  {
    id: 'remote-app',
    severity: 'high',
    title: 'Asks you to install an unusual app',
    why: 'Screen-sharing tools and APK files can let someone control your phone and bank apps.',
    match: /\b(?:anydesk|teamviewer|quicksupport|rustdesk)\b|\.apk\b|\bapk file\b/i,
    unless: DENIES,
  },
  {
    id: 'no-interview',
    severity: 'high',
    title: 'Offers the job without an interview',
    why: 'Real employers assess you before making an offer.',
    match:
      /\b(?:no|without(?: any| an)?) interviews?\b|\b(?:directly|direct) (?:selected|selection|joining)\b|\bselected (?:directly|without)\b/i,
  },
  {
    id: 'telegram',
    severity: 'medium',
    title: 'Moves the conversation to a chat app',
    why: 'Some recruiters do use WhatsApp, but it hides who you are talking to. Confirm through the company’s own website first.',
    match: /\b(?:telegram|whats ?app)\b|\bwa\.me\/|\bt\.me\//i,
    unless: /\b(?:never|not|don'?t|won'?t)\b.{0,50}\b(?:telegram|whats ?app)\b/i,
  },
  {
    id: 'urgent',
    severity: 'medium',
    title: 'Pushes you to act quickly',
    why: 'Pressure stops people checking. A real offer survives a day of questions.',
    match:
      /\bwithin (?:\d+|one|two|a few|the next \d+) (?:hours?|hrs|minutes?)\b|\b(?:limited (?:seats|slots)|last chance|today only|act now|pay (?:now|immediately|today))\b|\b(?:offer|seat|slot)\b.{0,30}\b(?:cancell?ed|expires? today|forfeited)\b/i,
  },
  {
    id: 'documents',
    severity: 'medium',
    title: 'Asks for identity or bank documents',
    why: 'Employers need some of these after you join or accept a verified offer. Don’t send them before you have confirmed the company.',
    match: /\b(?:aadh?aar|pan card|passport copy|cancell?ed cheque|bank (?:details|account|passbook|statement))\b/i,
    unless: DENIES,
  },
  {
    id: 'short-link',
    severity: 'medium',
    title: 'Uses a shortened link or a public form',
    why: 'These hide who collects your details. Look for the same role on the company’s careers page.',
    match: /\b(?:bit\.ly|tinyurl\.com|cutt\.ly|rb\.gy|is\.gd|forms\.gle|docs\.google\.com\/forms)\b/i,
  },
]

const FREE_MAIL =
  /^(?:gmail|googlemail|yahoo|ymail|outlook|hotmail|live|rediffmail|proton|protonmail|icloud|aol|zohomail)\./
// Domains these employers use themselves. A name match elsewhere is worth checking, not proof of fraud.
const EMPLOYERS: Array<[string, string[]]> = [
  ['infosys', ['infosys.com', 'infosysbpm.com']],
  ['wipro', ['wipro.com']],
  ['tcs', ['tcs.com', 'tcsion.com']],
  ['accenture', ['accenture.com']],
  ['cognizant', ['cognizant.com']],
  ['hcltech', ['hcltech.com']],
  ['capgemini', ['capgemini.com']],
  ['deloitte', ['deloitte.com']],
  ['flipkart', ['flipkart.com', 'flipkartcareers.com']],
  ['amazon', ['amazon.com', 'amazon.in', 'amazon.jobs']],
  ['microsoft', ['microsoft.com']],
]
const under = (host: string, domain: string): boolean =>
  host === domain || host.endsWith(`.${domain}`)

function clip(sentence: string, at: number): string {
  if (sentence.length <= 180) return sentence
  const start = Math.max(0, at - 60)
  const end = Math.min(sentence.length, start + 180)
  return `${start ? '…' : ''}${sentence.slice(start, end).trim()}${end < sentence.length ? '…' : ''}`
}

/** Runs entirely in the browser: job messages often hold personal details. */
export function checkMessage(input: string): ScamResult {
  const text = input
    .replace(/[\u200b-\u200d\u2060\ufeff]/g, '')
    .replace(/[‘’]/g, "'")
    .replace(/\b(rs|inr)\.\s*/gi, '$1 ')
    // Letters copied from a PDF wrap mid-sentence.
    .replace(/\r?\n(?=[a-z])/g, ' ')
  const sentences = text
    .split(/\n+|[.!?]+(?=\s|$)/)
    .map((part) => part.trim())
    .filter(Boolean)
  const findings: Finding[] = []

  for (const sentence of sentences) {
    const fee = FEE.exec(sentence)
    const request = PAY_REQUEST.exec(sentence)
    // "This is not a fee, only a deposit of Rs 2000" is still a request, so an amount overrides a denial.
    const asks =
      (fee && (!DENIES_FEE.test(sentence) || AMOUNT.test(sentence))) ||
      (request && !PAY_TO_YOU.test(sentence))
    if (asks) {
      findings.push({
        id: 'fee',
        severity: 'high',
        title: 'Asks you to pay',
        why: 'Employers pay you, not the other way round. “Refundable” deposits are a common version of this scam.',
        quote: clip(sentence, (fee || request)?.index ?? 0),
      })
      break
    }
  }

  const hosts = [
    ...[...text.matchAll(/[\w.+-]+@([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi)].map((found) => ({
      shown: found[0],
      host: found[1].toLowerCase(),
      email: true,
    })),
    ...[...text.matchAll(/\b(?:https?:\/\/|www\.)([a-z0-9-]+(?:\.[a-z0-9-]+)+)/gi)].map((found) => ({
      shown: found[0],
      host: found[1].toLowerCase(),
      email: false,
    })),
  ]
  const lookalike = hosts.find(({ host }) =>
    EMPLOYERS.some(
      ([name, domains]) =>
        host.split(/[.-]/).some((part) => part === name || (name.length > 4 && part.includes(name))) &&
        !domains.some((domain) => under(host, domain)),
    ),
  )
  if (lookalike)
    findings.push({
      id: 'lookalike',
      severity: 'high',
      title: 'Uses a well-known company’s name on a different domain',
      why: 'Adding words such as “careers” or “hr” to a company’s name is a common disguise. Compare it with the address on the company’s own website.',
      quote: lookalike.shown,
    })

  for (const rule of rules) {
    for (const sentence of sentences) {
      const found = rule.match.exec(sentence)
      if (!found || rule.unless?.test(sentence)) continue
      findings.push({
        id: rule.id,
        severity: rule.severity,
        title: rule.title,
        why: rule.why,
        quote: clip(sentence, found.index),
      })
      break
    }
  }

  const freeMail = hosts.find(({ host, email }) => email && FREE_MAIL.test(host))
  if (freeMail)
    findings.push({
      id: 'free-email',
      severity: 'medium',
      title: 'Writes from a personal email address',
      why: 'Some small firms do this. A large employer normally writes from its own domain.',
      quote: freeMail.shown,
    })

  findings.sort((a, b) => Number(b.severity === 'high') - Number(a.severity === 'high'))
  const level = findings.some((item) => item.severity === 'high')
    ? 'stop'
    : findings.length > 1
      ? 'careful'
      : findings.length === 1
        ? 'check'
        : 'clear'
  return { level, findings }
}
