import { MEETING_SHEETS, OFFICES, SIGNATURES, type OfficeId, type Signature } from '../data/route'

export type SigState = { status: 'todo' | 'left' | 'signed'; left?: number; signed?: number }
export type Counters = { visits: number; closed: number; returned: number }
export type Progress = { sigs: Record<string, SigState>; offices: Partial<Record<OfficeId, Counters>> }

export type OfficeStatus = 'done' | 'left' | 'ready' | 'partial' | 'locked'
export type OfficeView = {
  office: OfficeId
  status: OfficeStatus
  bring: Signature[]     // can be signed now
  later: Signature[]     // still blocked by another signature
  left: Signature[]      // handed over, waiting
  signed: Signature[]
  waitFor: OfficeId[]    // offices that must sign first
  waiting: number        // days since the oldest sheet was handed over
}

/** Days after which the app offers a reminder. A stated default, not a university rule. */
export const REMIND_AFTER = 5

const byId = new Map(SIGNATURES.map((s) => [s.id, s]))
export const stateOf = (p: Progress, id: string): SigState => p.sigs[id] ?? { status: 'todo' }
const isSigned = (p: Progress, id: string) => stateOf(p, id).status === 'signed'

/** Offices that must act before this line can be signed: earlier signatures, or whoever holds the paper now. */
function blockers(p: Progress, s: Signature): OfficeId[] {
  const earlier = s.after.filter((a) => !isSigned(p, a)).map((a) => byId.get(a)!.office)
  const holders = SIGNATURES.filter((x) => x.sheet === s.sheet && x.office !== s.office && stateOf(p, x.id).status === 'left').map((x) => x.office)
  return [...new Set([...earlier, ...holders])]
}

export const needsMeeting = (list: Signature[]) => list.some((s) => MEETING_SHEETS.includes(s.sheet))

export function officeView(p: Progress, office: OfficeId, day: number): OfficeView {
  const mine = SIGNATURES.filter((s) => s.office === office)
  const signed = mine.filter((s) => isSigned(p, s.id))
  const left = mine.filter((s) => stateOf(p, s.id).status === 'left')
  const todo = mine.filter((s) => stateOf(p, s.id).status === 'todo')
  const bring = todo.filter((s) => blockers(p, s).length === 0)
  const later = todo.filter((s) => !bring.includes(s))
  const waitFor = [...new Set(later.flatMap((s) => blockers(p, s)))]
  const waiting = Math.max(0, ...left.map((s) => day - (stateOf(p, s.id).left ?? day)))
  const status: OfficeStatus =
    signed.length === mine.length ? 'done'
    : left.length ? 'left'
    : bring.length === 0 ? 'locked'
    : later.length ? 'partial' : 'ready'
  return { office, status, bring, later, left, signed, waitFor, waiting }
}

export const allOffices = (p: Progress, day: number) =>
  (Object.keys(OFFICES) as OfficeId[]).map((o) => officeView(p, o, day))

export const lines = (list: Signature[]) => list.reduce((n, s) => n + s.lines, 0)
export const TOTAL_LINES = lines(SIGNATURES)
export const signedLines = (p: Progress) => lines(SIGNATURES.filter((s) => isSigned(p, s.id)))

/** How many signature lines cannot be collected until this office signs. */
export function blockedBy(p: Progress, office: OfficeId): number {
  const stuck = new Set(SIGNATURES.filter((s) => s.office === office && !isSigned(p, s.id)).map((s) => s.id))
  const own = new Set(stuck)
  const held = new Set(SIGNATURES.filter((s) => s.office === office && stateOf(p, s.id).status === 'left').map((s) => s.sheet))
  for (const s of SIGNATURES) if (held.has(s.sheet) && !isSigned(p, s.id)) stuck.add(s.id)
  for (let grew = true; grew;) {
    grew = false
    for (const s of SIGNATURES) {
      if (!stuck.has(s.id) && !isSigned(p, s.id) && s.after.some((a) => stuck.has(a))) { stuck.add(s.id); grew = true }
    }
  }
  return lines(SIGNATURES.filter((s) => stuck.has(s.id) && !own.has(s.id)))
}

type Outcome = 'signed' | 'left' | 'closed' | 'returned'
/** Records one visit. Pure: returns a new Progress. */
export function visit(p: Progress, office: OfficeId, day: number, outcome: Outcome, ids: string[] = []): Progress {
  const c = p.offices[office] ?? { visits: 0, closed: 0, returned: 0 }
  const counters = {
    visits: c.visits + 1,
    closed: c.closed + (outcome === 'closed' ? 1 : 0),
    returned: c.returned + (outcome === 'returned' ? 1 : 0),
  }
  const sigs = { ...p.sigs }
  for (const id of ids) {
    const was = stateOf(p, id)
    if (outcome === 'signed') sigs[id] = { ...was, status: 'signed', signed: day }
    if (outcome === 'left') sigs[id] = { status: 'left', left: day }
    if (outcome === 'returned') sigs[id] = { status: 'todo' }
  }
  return { sigs, offices: { ...p.offices, [office]: counters } }
}

/** Longest wait per office, for the summary. */
export function waits(p: Progress, day: number) {
  return (Object.keys(OFFICES) as OfficeId[]).flatMap((office) => {
    const spans = SIGNATURES.filter((s) => s.office === office).map((s) => stateOf(p, s.id))
      .filter((s) => s.status !== 'todo').map((s) => (s.left === undefined ? 0 : (s.signed ?? day) - s.left))
    return spans.length ? [{ office, days: Math.max(...spans) }] : []
  }).sort((a, b) => b.days - a.days)
}
