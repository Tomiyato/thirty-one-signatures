// Finds contradictions inside the packet before an office does.
export const PERIOD_DOCS = ['invitation', 'application', 'agreement', 'deptMinutes', 'councilMinutes'] as const
export const CREDIT_DOCS = ['application', 'agreement', 'schedule'] as const
export type PeriodDoc = (typeof PERIOD_DOCS)[number]
export type CreditDoc = (typeof CREDIT_DOCS)[number]

export type Packet = {
  periods: Partial<Record<PeriodDoc, { from: string; to: string }>>
  credits: Partial<Record<CreditDoc, string>>
  courses?: { home?: string; abroad?: string }
}
export type Issue =
  | { kind: 'period'; doc: PeriodDoc; field: 'from' | 'to'; value: string; expected: string }
  | { kind: 'order'; doc: PeriodDoc }
  | { kind: 'courses'; doc: 'schedule'; value: number; expected: number }
  | { kind: 'credits'; doc: CreditDoc; value: number; expected: number }

const num = (s?: string) => {
  const n = Number((s ?? '').trim().replace(',', '.'))
  return (s ?? '').trim() !== '' && Number.isFinite(n) ? n : undefined
}

/** The invitation is the reference: the host university decides the dates. */
export function checkPacket(p: Packet): Issue[] {
  const issues: Issue[] = []
  const ref = p.periods.invitation
  for (const doc of PERIOD_DOCS) {
    const v = p.periods[doc]
    if (!v) continue
    if (v.from && v.to && v.from > v.to) issues.push({ kind: 'order', doc })
    if (doc === 'invitation' || !ref) continue
    for (const field of ['from', 'to'] as const) {
      if (v[field] && ref[field] && v[field] !== ref[field]) issues.push({ kind: 'period', doc, field, value: v[field], expected: ref[field] })
    }
  }
  const expected = num(p.credits.agreement)
  if (expected !== undefined) {
    for (const doc of ['application', 'schedule'] as const) {
      const value = num(p.credits[doc])
      if (value !== undefined && value !== expected) issues.push({ kind: 'credits', doc, value, expected })
    }
  }
  // Rule met by the real packet: at least half of the semester's courses must be taken for transfer.
  // Thesis work and research do not count: the accepted packet had 3 of 5 taught courses.
  const home = num(p.courses?.home), abroad = num(p.courses?.abroad)
  if (home !== undefined && abroad !== undefined && abroad * 2 < home) {
    issues.push({ kind: 'courses', doc: 'schedule', value: abroad, expected: Math.ceil(home / 2) })
  }
  return issues
}

export function filled(p: Packet) {
  const periods = PERIOD_DOCS.filter((d) => p.periods[d]?.from && p.periods[d]?.to).length
  const credits = CREDIT_DOCS.filter((d) => num(p.credits[d]) !== undefined).length
  const courses = num(p.courses?.home) !== undefined && num(p.courses?.abroad) !== undefined ? 1 : 0
  return { done: periods + credits + courses, total: PERIOD_DOCS.length + CREDIT_DOCS.length + 1 }
}
