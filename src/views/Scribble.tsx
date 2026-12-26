/** A repeatable ink scribble per office, so the same office always signs the same way. */
export function Scribble({ seed, delay = 0 }: { seed: string; delay?: number }) {
  let r = [...seed].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7)
  const f = () => (r = (r * 73 + 41) % 997) / 997
  let d = `M4 ${18 + f() * 5}`
  for (let k = 0; k < 4; k++) {
    const w = 5 + f() * 5, h = 9 + f() * 12
    d += ` c${w * 0.3} ${-h} ${w * 1.1} ${-h} ${w * 0.7} ${f() * 2} s${w * 0.2} ${h * 0.6} ${w * 0.6} ${-1 + f() * 2}`
  }
  return <svg viewBox="0 0 52 28"><path style={{ animationDelay: `${delay}s` }} d={`${d} q6 -5 11 -1`} /></svg>
}
