import { useState } from 'react'
import { OFFICES, REASONS, SHEETS, SIGNATURES, type OfficeId, type ReasonId, type SheetId, type Signature } from '../data/route'
import type { Dict, Lang } from '../i18n'
import { allOffices, blockedBy, lines, needsMeeting, officeView, REMIND_AFTER, signedLines, TOTAL_LINES, visit, type OfficeStatus, type Progress } from '../lib/plan'
import { sendReport, type ReportCount } from '../lib/reports'
import { Scribble } from './Scribble'

type Props = {
  t: Dict; lang: Lang; day: number; progress: Progress; counts: ReportCount[] | null; isExample: boolean
  onChange: (p: Progress) => void; onShared: () => void; say: (m: string) => void; copy: (s: string) => void
}
const ORDER: OfficeStatus[] = ['left', 'ready', 'partial', 'locked', 'done']

export function RouteView(props: Props) {
  const { t, lang, day, progress } = props
  const views = allOffices(progress, day)
  const [picked, setPicked] = useState<OfficeId>(() => (views.find((v) => v.status === 'left') ?? views.find((v) => v.status === 'ready') ?? views[0]).office)
  const [open, setOpen] = useState(false)
  const choose = (o: OfficeId) => { setPicked(o); setOpen(true); if (innerWidth <= 860) scrollTo(0, 0) }

  return (
    <main>
      <h1 className="h1">{t.progress(signedLines(progress), TOTAL_LINES)}</h1>
      <div className={open ? 'work open' : 'work'}>
        <section className="paper list">
          {ORDER.map((status) => {
            const group = views.filter((v) => v.status === status)
              .sort((a, b) => Number(needsMeeting(b.bring)) - Number(needsMeeting(a.bring)))
            return group.length > 0 && (
              <div key={status}><h2>{t.groups[status]}</h2>
                <ul>{group.map((v) => {
                  const mine = SIGNATURES.filter((s) => s.office === v.office)
                  const late = v.status === 'left' && v.waiting >= REMIND_AFTER
                  const note = v.status === 'left' ? t.waitingFor(v.waiting) : v.status === 'ready' ? t.sheets(v.bring.length)
                    : v.status === 'done' ? '' : t.after(v.waitFor.map((o) => OFFICES[o][lang]).join(', '))
                  return (
                    <li key={v.office}><button className="office" aria-current={picked === v.office} onClick={() => choose(v.office)}>
                      <span>{OFFICES[v.office][lang]}{note && <small className={late ? 'late' : ''}>{note}</small>}</span>
                      <span className="slots" aria-hidden="true">{mine.flatMap((s) => Array.from({ length: s.lines }, (_, i) => (
                        <i key={s.id + i}>{progress.sigs[s.id]?.status === 'signed' && <Scribble seed={v.office} />}</i>
                      )))}</span>
                    </button></li>
                  )
                })}</ul>
              </div>
            )
          })}
        </section>
        <OfficePanel key={picked} {...props} office={picked} onBack={() => setOpen(false)} />
      </div>
    </main>
  )
}

function OfficePanel({ t, lang, day, progress, counts, isExample, onChange, onShared, say, copy, office, onBack }: Props & { office: OfficeId; onBack: () => void }) {
  const v = officeView(progress, office, day)
  const active = [...v.left, ...v.bring]
  const [off, setOff] = useState<string[]>([])
  const [returning, setReturning] = useState(false)
  const [sheet, setSheet] = useState<SheetId | ''>('')
  const [reason, setReason] = useState<ReasonId | ''>('')
  const [busy, setBusy] = useState(false)
  const ids = active.filter((s) => !off.includes(s.id)).map((s) => s.id)
  const names = (o: OfficeId[]) => o.map((x) => OFFICES[x][lang]).join(', ')
  const blocked = blockedBy(progress, office)
  const mine = (counts ?? []).filter((c) => c.office === office).sort((a, b) => b.total - a.total)

  const act = (outcome: 'signed' | 'left' | 'closed', message: string) => {
    if (outcome !== 'closed' && !ids.length) return say(t.pickOne)
    say(message)
    onChange(visit(progress, office, day, outcome, outcome === 'closed' ? [] : ids))
    setOff([])
  }
  const saveReturn = async () => {
    if (!sheet || !reason) return say(t.pickWhy)
    setBusy(true)
    onChange(visit(progress, office, day, 'returned', [`${sheet}:${office}`]))
    if (isExample) say(t.tReturned)
    else { const ok = await sendReport(office, sheet, reason); say(ok ? t.tShared : t.tNotShared); if (ok) onShared() }
    setBusy(false); setReturning(false); setSheet(''); setReason('')
  }
  const rows = (list: Signature[]) => <ul className="plain">{list.map((s) => <li key={s.id}>{SHEETS[s.sheet][lang]}</li>)}</ul>
  const ticks = (title: string, list: Signature[]) => list.length > 0 && (
    <><h3>{title}</h3><div className="ticks">{list.map((s) => (
      <label key={s.id}><input type="checkbox" checked={!off.includes(s.id)} onChange={(e) => setOff(e.target.checked ? off.filter((x) => x !== s.id) : [...off, s.id])} />
        <span>{SHEETS[s.sheet][lang]}{s.lines > 1 && <small>{t.twoLines}</small>}</span></label>
    ))}</div></>
  )

  return (
    <section className="panel" aria-label={OFFICES[office][lang]}>
      <button className="btn backb" onClick={onBack}>{t.back}</button>
      <h2>{OFFICES[office][lang]}</h2>
      {v.status === 'partial' && <p className="tip">{t.partialTip(names(v.waitFor), v.bring.length + v.later.length)}</p>}
      {v.status === 'locked' && <p className="tip">{t.lockedTip(names(v.waitFor))}</p>}

      {needsMeeting([...v.left, ...v.bring]) && <p className="tip">{t.meeting}</p>}

      {v.left.length > 0 && v.waiting >= REMIND_AFTER && (() => {
        const what = v.left.map((s) => SHEETS[s.sheet][lang].toLowerCase()).join(', ')
        const text = v.left.every((s) => needsMeeting([s])) ? t.meetingReminder(what, v.waiting) : t.reminder(what, v.waiting, blocked)
        return <div className="alarm"><h3>{t.stuck(v.waiting)}</h3><p>{t.stuckBlocks(blocked)}</p>
          <blockquote>{text}</blockquote><button className="btn main" onClick={() => copy(text)}>{t.copy}</button></div>
      })()}

      {ticks(t.leftThere, v.left)}
      {ticks(t.bring, v.bring)}
      {v.later.length > 0 && <><h3>{t.bringLater}</h3>{rows(v.later)}</>}
      {v.signed.length > 0 && <><h3>{t.signedHere}</h3>{rows(v.signed)}</>}

      {active.length > 0 && !returning && (
        <><h3>{t.what}</h3>{lines(active) > 1 && <p>{t.pick}</p>}
          <div className="row">
            <button className="btn main" onClick={() => act('signed', t.tSigned)}>{t.signedBtn}</button>
            {v.bring.length > 0 && <button className="btn" onClick={() => act('left', t.tLeft)}>{t.leaveBtn}</button>}
            <button className="btn" onClick={() => act('closed', t.tClosed)}>{t.closedBtn}</button>
            <button className="btn red" onClick={() => { setSheet(active.length === 1 ? active[0].sheet : ''); setReturning(true) }}>{t.returnBtn}</button>
          </div></>
      )}
      {returning && (
        <div className="returnbox">
          <fieldset><legend>{t.whichSheet}</legend>{active.map((s) => <label key={s.id}><input type="radio" name="sheet" checked={sheet === s.sheet} onChange={() => setSheet(s.sheet)} /><span>{SHEETS[s.sheet][lang]}</span></label>)}</fieldset>
          <fieldset><legend>{t.why}</legend>{(Object.keys(REASONS) as ReasonId[]).map((r) => <label key={r}><input type="radio" name="reason" checked={reason === r} onChange={() => setReason(r)} /><span>{REASONS[r][lang]}</span></label>)}</fieldset>
          <p>{isExample ? t.shareNoteDemo : t.shareNote}</p>
          <div className="row"><button className="btn main" disabled={busy} onClick={() => void saveReturn()}>{t.save}</button><button className="btn" disabled={busy} onClick={() => setReturning(false)}>{t.cancel}</button></div>
        </div>
      )}

      <h3>{t.reports}</h3>
      {counts === null ? <p>{t.offline}</p> : mine.length === 0 ? <p>{t.noReports}</p>
        : <ul className="plain">{mine.map((c) => <li key={c.reason}>{REASONS[c.reason][lang]}: {c.total}</li>)}</ul>}
    </section>
  )
}
