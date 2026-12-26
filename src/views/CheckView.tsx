import { longDate, type Dict, type Lang } from '../i18n'
import { checkPacket, CREDIT_DOCS, filled, PERIOD_DOCS, type Issue, type Packet, type PeriodDoc } from '../lib/check'

type Props = { t: Dict; lang: Lang; packet: Packet; onChange: (p: Packet) => void; onNext: () => void }

export function CheckView({ t, lang, packet, onChange, onNext }: Props) {
  const issues = checkPacket(packet)
  const { done, total } = filled(packet)
  const date = (iso: string) => longDate(iso, lang)
  const text = (i: Issue) =>
    i.kind === 'order' ? t.iOrder(t.docs[i.doc])
    : i.kind === 'courses' ? t.iCourses(i.value, i.expected)
    : i.kind === 'credits' ? t.iCredits(t.docs[i.doc], i.value, i.expected)
    : (i.field === 'from' ? t.iFrom : t.iTo)(t.docs[i.doc], date(i.value), date(i.expected))
  const bad = (doc: PeriodDoc, field: 'from' | 'to') => issues.some((i) => i.doc === doc && (i.kind === 'order' || (i.kind === 'period' && i.field === field)))
  const setPeriod = (doc: PeriodDoc, field: 'from' | 'to', value: string) =>
    onChange({ ...packet, periods: { ...packet.periods, [doc]: { from: '', to: '', ...packet.periods[doc], [field]: value } } })

  return (
    <main>
      <h1 className="h1">{t.checkTitle}</h1>
      <p className="lede">{t.checkLead}</p>
      <div className="check">
        <section className="paper form">
          <h2>{t.period}</h2>
          {PERIOD_DOCS.map((doc) => (
            <fieldset key={doc}><legend>{t.docs[doc]}</legend>
              {(['from', 'to'] as const).map((f) => (
                <label key={f}><span>{t[f]}</span>
                  <input type="date" value={packet.periods[doc]?.[f] ?? ''} aria-invalid={bad(doc, f)} onChange={(e) => setPeriod(doc, f, e.target.value)} />
                </label>
              ))}
            </fieldset>
          ))}
          <h2>{t.credits}</h2>
          <div className="credits">{CREDIT_DOCS.map((doc) => (
            <label key={doc}><span>{t.docs[doc]}</span>
              <input inputMode="decimal" maxLength={6} value={packet.credits[doc] ?? ''} aria-invalid={issues.some((i) => i.kind === 'credits' && i.doc === doc)}
                onChange={(e) => onChange({ ...packet, credits: { ...packet.credits, [doc]: e.target.value } })} />
            </label>
          ))}</div>
          <h2>{t.courses}</h2>
          <div className="credits two">{(['home', 'abroad'] as const).map((k) => (
            <label key={k}><span>{k === 'home' ? t.coursesHome : t.coursesAbroad}</span>
              <input inputMode="numeric" maxLength={3} value={packet.courses?.[k] ?? ''} aria-invalid={k === 'abroad' && issues.some((i) => i.kind === 'courses')}
                onChange={(e) => onChange({ ...packet, courses: { ...packet.courses, [k]: e.target.value } })} />
            </label>
          ))}</div>
        </section>
        <div className="side"><section className={issues.length ? 'result bad' : 'result'} aria-live="polite">
          <h2>{issues.length ? t.issues(issues.length) : done < 2 ? t.nothing : t.noIssues}</h2>
          {issues.length > 0 && <ul>{issues.map((i) => <li key={`${i.kind}-${i.doc}-${i.kind === 'period' ? i.field : ''}`}>{text(i)}</li>)}</ul>}
          {!issues.length && <p>{done < 2 ? t.nothingLead : done === total ? t.complete : t.partial(done, total)}</p>}
          <button className="btn main" onClick={onNext}>{t.goRoute}</button>
        </section>
        <section className="real"><h2>{t.realTitle}</h2><ul>{t.real.map((x) => <li key={x}>{x}</li>)}</ul></section></div>
      </div>
    </main>
  )
}
