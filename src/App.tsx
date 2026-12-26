import { useEffect, useRef, useState } from 'react'
import { DICT, LANGS, type Lang } from './i18n'
import { signedLines, TOTAL_LINES } from './lib/plan'
import { loadCounts, type ReportCount } from './lib/reports'
import { clear, dayNumber, demo, DEMO_DAY, fresh, load, save, type Saved } from './lib/store'
import { HeroSheet } from './views/HeroSheet'
import { CheckView } from './views/CheckView'
import { RouteView } from './views/RouteView'
import { SummaryView } from './views/SummaryView'

type View = 'home' | 'check' | 'route' | 'summary'
const firstLang = (): Lang => {
  try { const l = localStorage.getItem('signatures.lang'); if (l && l in LANGS) return l as Lang } catch { /* storage blocked */ }
  const own = navigator.language.slice(0, 2).toLowerCase()
  return own in LANGS ? (own as Lang) : 'en'
}

export function App() {
  const [lang, setLang] = useState<Lang>(firstLang)
  const [view, setView] = useState<View>('home')
  const [mine, setMine] = useState<Saved | null>(load)
  const [example, setExample] = useState<{ data: Saved; day: number } | null>(null)
  const [counts, setCounts] = useState<ReportCount[] | null>(null)
  const [toast, setToast] = useState('')
  const timer = useRef<number>(undefined)
  const t = DICT[lang]

  const refresh = () => { void loadCounts().then(setCounts) }
  useEffect(refresh, [])
  useEffect(() => { document.documentElement.lang = lang; document.title = t.home; try { localStorage.setItem('signatures.lang', lang) } catch { /* storage blocked */ } }, [lang, t])
  useEffect(() => { scrollTo(0, 0) }, [view])

  const say = (m: string) => { setToast(m); clearTimeout(timer.current); timer.current = window.setTimeout(() => setToast(''), 3800) }
  const data = example?.data ?? mine
  const day = example ? example.day : mine ? dayNumber(mine.start) : 1
  const update = (patch: Partial<Saved>) => {
    if (example) return setExample({ ...example, data: { ...example.data, ...patch } })
    if (!mine) return
    const next = { ...mine, ...patch }
    save(next); setMine(next)
  }
  const openMine = () => { setExample(null); if (!mine) { const f = fresh(); save(f); setMine(f) } setView(mine ? 'route' : 'check') }
  const openDemo = () => { setExample({ data: demo(), day: DEMO_DAY }); setView('route') }
  const copy = async (text: string) => { try { await navigator.clipboard.writeText(text); say(t.copied) } catch { say(t.copyFail) } }
  const common = { t, lang, day }

  return (
    <>
      {example && view !== 'home' && (
        <div className="demobar"><span>{t.demoBar}</span>
          <button onClick={() => setExample({ ...example, day: example.day + 1 })}>{t.nextDay}</button>
          <button onClick={() => setExample({ ...example, day: example.day + 7 })}>{t.nextWeek}</button>
        </div>
      )}
      <div className="wrap">
        <header className="top">
          <button className="brand" onClick={() => setView('home')}>{t.home}</button>
          {data && view !== 'home' && (
            <nav>{(['check', 'route', 'summary'] as const).map((v) => (
              <button key={v} className="tab" aria-current={view === v ? 'page' : undefined} onClick={() => setView(v)}>{t[v]}</button>
            ))}</nav>
          )}
          <div className="langs" role="group" aria-label="Language">
            {(Object.keys(LANGS) as Lang[]).map((l) => <button key={l} lang={l} aria-pressed={lang === l} onClick={() => setLang(l)}>{LANGS[l]}</button>)}
          </div>
        </header>

        {(view === 'home' || !data) ? (
          <main className="home"><div>
            <h1>{t.title}</h1>
            <p className="lead">{t.lead}</p>
            <div className="row">
              <button className="btn main" onClick={openDemo}>{t.demo}</button>
              <button className="btn" onClick={openMine}>{mine ? t.resume : t.begin}</button>
            </div>
            <p className="soft">{t.demoNote} {t.privacy}</p>
            <p className="soft">{t.origin}</p></div>
            <HeroSheet />
          </main>
        ) : view === 'check' ? (
          <CheckView {...common} packet={data.packet} onChange={(packet) => update({ packet })} onNext={() => setView('route')} />
        ) : view === 'route' ? (
          <RouteView {...common} progress={data.progress} counts={counts} isExample={!!example} say={say} copy={copy}
            onChange={(progress) => { update({ progress }); if (signedLines(progress) === TOTAL_LINES) say(t.allDone) }} onShared={refresh} />
        ) : (
          <SummaryView {...common} progress={data.progress} copy={copy}
            onReset={example ? undefined : () => { if (confirm(t.resetAsk)) { clear(); setMine(null); setView('home') } }} />
        )}
      </div>
      <div className={toast ? 'toast on' : 'toast'} role="status">{toast}</div>
    </>
  )
}
