import type { Packet } from './check'
import { visit, type Progress } from './plan'

export type Saved = { v: 1; start: string; progress: Progress; packet: Packet }
const KEY = 'signatures.packet.v1'

export const todayIso = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const dayNumber = (start: string) =>
  Math.max(1, Math.round((Date.parse(todayIso()) - Date.parse(start)) / 86_400_000) + 1)

export const fresh = (): Saved => ({ v: 1, start: todayIso(), progress: { sigs: {}, offices: {} }, packet: { periods: {}, credits: {} } })

export function load(): Saved | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Saved | null
    return s?.v === 1 && s.progress?.sigs && s.progress.offices && s.packet?.periods && s.packet.credits && !Number.isNaN(Date.parse(s.start)) ? s : null
  } catch { return null }
}
export function save(s: Saved) { try { localStorage.setItem(KEY, JSON.stringify(s)) } catch { /* private mode: keep working in memory */ } }
export function clear() { try { localStorage.removeItem(KEY) } catch { /* nothing stored */ } }

/** Invented student. Day 12: most people signed at once, one meeting extract has been missing since day 1. */
export const DEMO_DAY = 12
export function demo(): Saved {
  let p: Progress = { sigs: {}, offices: {} }
  p = visit(p, 'deptSecretary', 1, 'left', ['deptMinutes:deptSecretary'])
  p = visit(p, 'head', 1, 'signed', ['application:head', 'schedule:head'])
  p = visit(p, 'adviser', 1, 'signed', ['schedule:adviser', 'plan:adviser'])
  p = visit(p, 'viceDean', 2, 'closed')
  p = visit(p, 'teacherA', 2, 'signed', ['schedule:teacherA'])
  const period = { from: '2027-04-01', to: '2027-08-31' }
  return {
    ...fresh(), progress: p,
    packet: {
      periods: { invitation: period, application: { ...period, from: '2027-04-10' }, agreement: period, deptMinutes: period, councilMinutes: period },
      credits: { application: '15', agreement: '15', schedule: '12' },
      courses: { home: '6', abroad: '2' },
    },
  }
}
