import { OFFICES } from '../data/route'
import type { Dict, Lang } from '../i18n'
import { signedLines, TOTAL_LINES, waits, type Counters, type Progress } from '../lib/plan'

type Props = { t: Dict; lang: Lang; day: number; progress: Progress; copy: (s: string) => void; onReset?: () => void }

export function SummaryView({ t, lang, day, progress, copy, onReset }: Props) {
  const list = waits(progress, day)
  const all = Object.values(progress.offices) as Counters[]
  const sum = (k: keyof Counters) => all.reduce((n, c) => n + c[k], 0)
  const signed = signedLines(progress)
  const last = Math.max(1, ...Object.values(progress.sigs).map((s) => s.signed ?? 0))
  const days = signed === TOTAL_LINES ? last : day
  const reset = onReset && <button className="btn red" onClick={onReset}>{t.reset}</button>
  if (!all.length) return <main className="paper sum"><h1>{t.sumEmpty}</h1><p>{t.sumEmptyLead}</p>{reset}</main>

  const top = list[0]
  const title = top && top.days > 0 ? t.sumTitle(OFFICES[top.office][lang], top.days, days) : t.sumFast
  const rows: [string, string][] = [
    [t.total.signatures, `${signed} / ${TOTAL_LINES}`], [t.total.days, String(days)], [t.total.visits, String(sum('visits'))],
    [t.total.closed, String(sum('closed'))], [t.total.returned, String(sum('returned'))],
  ]
  const span = (n: number) => (n ? t.days(n) : t.sameDay)
  const text = [title, ...list.map((w) => `${OFFICES[w.office][lang]}: ${span(w.days)}`), ...rows.map(([a, b]) => `${a}: ${b}`)].join('\n')
  return (
    <main className="paper sum">
      <h1>{title}</h1><p>{t.sumLead}</p>
      <ul className="bars">{list.map((w, i) => (
        <li key={w.office} className={i === 0 && w.days > 0 ? 'max' : ''}><span className="name">{OFFICES[w.office][lang]}</span>
          <span className="track"><i style={{ width: `${Math.max(1, (w.days / Math.max(1, top.days)) * 100)}%` }} /></span><span>{span(w.days)}</span></li>
      ))}</ul>
      <dl>{rows.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <div className="row"><button className="btn main" onClick={() => copy(text)}>{t.copySum}</button>{reset}</div>
    </main>
  )
}
