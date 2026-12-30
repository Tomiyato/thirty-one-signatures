import { readdirSync, readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { OFFICES, REASONS, SHEETS, SIGNATURES, type OfficeId } from '../data/route'
import { allOffices, blockedBy, officeView, signedLines, TOTAL_LINES, visit, waits, type Progress } from './plan'
import { checkPacket } from './check'
import { DICT, longDate } from '../i18n'

const empty: Progress = { sigs: {}, offices: {} }
const signAll = (p: Progress, o: OfficeId, day = 1) => visit(p, o, day, 'signed', officeView(p, o, day).bring.map((s) => s.id))

describe('route data', () => {
  it('matches the real packet: 31 signature lines, 7 sheets, 18 offices', () => {
    expect(TOTAL_LINES).toBe(31)
    expect(Object.keys(SHEETS)).toHaveLength(7)
    expect(new Set(SIGNATURES.map((s) => s.office)).size).toBe(18)
    expect(Object.keys(OFFICES)).toHaveLength(18)
  })
  it('has unique ids and only known prerequisites', () => {
    const ids = new Set(SIGNATURES.map((s) => s.id))
    expect(ids.size).toBe(SIGNATURES.length)
    expect(SIGNATURES.flatMap((s) => s.after).every((a) => ids.has(a))).toBe(true)
  })
  it('uses the same codes as the database', () => {
    const sql = readdirSync('migrations').map((f) => readFileSync(`migrations/${f}`, 'utf8')).join('\n')
    for (const code of [...Object.keys(OFFICES), ...Object.keys(SHEETS), ...Object.keys(REASONS)]) expect(sql).toContain(`'${code}'`)
  })
})

describe('translations', () => {
  it('writes dates in words', () => {
    expect(longDate('2027-04-10', 'kk')).toBe('2027 ж. 10 сәуір')
    expect(longDate('2027-12-01', 'en')).toBe('1 December 2027')
  })
  const flat = (o: object, at = ''): string[] => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' ? flat(v, `${at}${k}.`) : [`${at}${k}=${typeof v === 'function' ? v('A', 2, 3) : v}`]))
  it('has every text in every language, none left in another one', () => {
    const [en, ru, kk] = [DICT.en, DICT.ru, DICT.kk].map((d) => flat(d))
    expect(kk).toHaveLength(en.length)
    expect(ru).toHaveLength(en.length)
    expect(kk.filter((x) => ru.includes(x))).toEqual([])
    expect([...ru, ...kk].filter((x) => en.includes(x))).toEqual([])
    expect([...en, ...ru, ...kk].filter((x) => /undefined|NaN/.test(x))).toEqual([])
  })
})

describe('plan', () => {
  it('tells the student to bring three sheets to the head in one visit', () => {
    expect(officeView(empty, 'head', 1).bring.map((s) => s.sheet).sort()).toEqual(['application', 'deptMinutes', 'schedule'])
  })
  it('advises waiting when one more sheet will be ready for the same office', () => {
    const v = officeView(empty, 'dean', 1)
    expect(v.status).toBe('partial')
    expect(v.waitFor).toEqual(['viceDean'])
  })
  it('keeps accounting locked until the dean signs', () => {
    expect(officeView(empty, 'accounting', 1).status).toBe('locked')
    const p = signAll(signAll(signAll(empty, 'head'), 'viceDean'), 'dean')
    expect(officeView(p, 'accounting', 1).status).toBe('ready')
  })
  it('collects everything in 18 visits when full bundles are carried', () => {
    let p = empty, visits = 0
    for (let v; (v = allOffices(p, 1).find((x) => x.status === 'ready'));) { p = signAll(p, v.office); visits++ }
    expect(signedLines(p)).toBe(31)
    expect(visits).toBe(18)
  })
  it('counts what a stuck office blocks', () => {
    expect(blockedBy(empty, 'head')).toBe(10)
    expect(blockedBy(empty, 'accounting')).toBe(0)
  })
  it('does not ask for a sheet that another office is holding', () => {
    const p = visit(empty, 'deptSecretary', 1, 'left', ['deptMinutes:deptSecretary'])
    const v = officeView(p, 'head', 2)
    expect(v.bring.map((s) => s.sheet)).toEqual(['application', 'schedule'])
    expect(v.waitFor).toEqual(['deptSecretary'])
    expect(blockedBy(p, 'deptSecretary')).toBe(1)
    expect(officeView(visit(p, 'deptSecretary', 31, 'signed', ['deptMinutes:deptSecretary']), 'head', 31).status).toBe('ready')
  })
  it('measures waiting and resets it after a return', () => {
    const id = 'application:head'
    const p = visit(empty, 'head', 1, 'left', [id])
    expect(officeView(p, 'head', 12).waiting).toBe(11)
    expect(waits(visit(p, 'head', 31, 'signed', [id]), 31)[0]).toEqual({ office: 'head', days: 30 })
    expect(officeView(visit(p, 'head', 3, 'returned', [id]), 'head', 12).waiting).toBe(0)
  })
})

describe('packet check', () => {
  const ok = { from: '2025-10-01', to: '2026-02-28' }
  it('finds minutes that start earlier than the invitation', () => {
    expect(checkPacket({ periods: { invitation: ok, application: ok, deptMinutes: { ...ok, from: '2025-09-14' } }, credits: {} }))
      .toEqual([{ kind: 'period', doc: 'deptMinutes', field: 'from', value: '2025-09-14', expected: '2025-10-01' }])
  })
  it('accepts matching sheets, comma decimals and unfilled fields', () => {
    expect(checkPacket({ periods: { invitation: ok, agreement: ok }, credits: { agreement: '15', application: '15,0', schedule: '' } })).toEqual([])
  })
  it('wants at least half of the courses transferred', () => {
    const c = (home: string, abroad: string) => checkPacket({ periods: {}, credits: {}, courses: { home, abroad } })
    expect(c('6', '2')).toEqual([{ kind: 'courses', doc: 'schedule', value: 2, expected: 3 }])
    expect(c('6', '3')).toEqual([])
    expect(c('5', '2')).toHaveLength(1)
    expect(c('5', '3')).toEqual([]) // the real accepted packet
    expect(c('', '2')).toEqual([])
  })
  it('finds a credit mismatch and a reversed period', () => {
    expect(checkPacket({ periods: { application: { from: ok.to, to: ok.from } }, credits: { agreement: '15', schedule: '12.5' } }).map((i) => i.kind))
      .toEqual(['order', 'credits'])
  })
})

describe('page without JavaScript', () => {
  it('says the same as the app', () => {
    const html = readFileSync('index.html', 'utf8')
    for (const text of [DICT.en.title, DICT.en.lead, DICT.en.origin, DICT.en.privacy, DICT.en.demo]) expect(html).toContain(text)
  })
})
