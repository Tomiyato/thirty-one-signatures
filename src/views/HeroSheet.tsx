import { SIGNATURES } from '../data/route'
import { Scribble } from './Scribble'

const LINES = SIGNATURES.flatMap((s) => Array.from({ length: s.lines }, (_, i) => ({ key: s.id + i, office: s.office })))
const MISSING = 13

/** The whole packet at a glance: every signature line, with one still empty. */
export function HeroSheet() {
  return (
    <div className="paper hero" aria-hidden="true">{LINES.map((l, i) => (
      <i key={l.key} className={i === MISSING ? 'missing' : ''}>{i !== MISSING && <Scribble seed={l.office} delay={i * 0.035} />}</i>
    ))}</div>
  )
}
