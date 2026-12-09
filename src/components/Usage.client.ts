import { trim, view, add, etDay, STALE } from '../lib/usage'
// Over 65 minutes old: fetch the gist once and repaint in place. Any failure keeps the build's numbers.
for (const el of document.querySelectorAll<HTMLElement>('[data-usage]')) {
  const was = Date.parse(el.dataset.generated ?? '')
  if (!(Date.now() - was > STALE)) continue
  fetch(`${el.dataset.feed}?t=${Math.floor(Date.now() / 6e4)}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((raw) => {
      const u = trim(raw)
      if (!u || Date.parse(u.generatedAt) <= was) return
      const v = view(u, etDay(Date.now()))
      const set = (k: string, s: string) => { const n = el.querySelector(`[data-u="${k}"]`); if (n) n.textContent = s }
      set('total', v.total); set('since', v.since); set('claude', v.claudeSummary); set('github', v.githubSummary); set('updated', v.updated)
      set('days', v.days); set('peak', v.peak); set('contributions', v.contributions); set('ghPeak', v.ghPeak)
      el.querySelector('time')?.setAttribute('datetime', u.generatedAt)
      el.dataset.generated = u.generatedAt
      for (const cal of el.querySelectorAll<HTMLElement>('[data-cal]')) {
        const len = cal.dataset.cal === 'github' ? v.github : v.claude
        // ponytail: squares cover the build's 26 weeks; a day past the build's week waits for the next build.
        cal.querySelectorAll('i').forEach((t, i) => {
          const d = add(cal.dataset.start!, i), n = len(d)
          t.style.setProperty('--v', n ? String(n) : '0')
          t.classList.toggle('t', d === v.today)
        })
      }
      // The month table: the build's year of months, so only the counts change. A column keeps its
      // build value unless the feed has that month; the folded "to" column has no single month.
      const rows = new Map(v.months(Array.from({ length: 53 * 7 }, (_, i) => add(el.dataset.year!, i))).map((r) => [r[0], r]))
      const heads = [...el.querySelectorAll('.usage-table thead th')].slice(1).map((th) => th.textContent)
      el.querySelectorAll('[data-u="months"] tr').forEach((tr, k) => {
        tr.querySelectorAll('td').forEach((td, j) => { const r = rows.get(heads[j] ?? ''); if (r) { td.textContent = k ? r[2] : brief3(r[1]); if (!k) td.title = r[1] } })
      })
    })
    .catch(() => {})
}
