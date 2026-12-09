import { trim, view, add, etDay, STALE } from '../../lib/usage'
// As Usage.astro does: past 65 minutes old, ask the gist once and repaint in place. Any failure
// keeps the build's numbers.
for (const el of document.querySelectorAll<HTMLElement>('[data-burn]')) {
  const was = Date.parse(el.dataset.generated ?? '')
  if (!(Date.now() - was > STALE)) continue
  fetch(`${el.dataset.feed}?t=${Math.floor(Date.now() / 6e4)}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((raw) => {
      const u = trim(raw)
      if (!u || Date.parse(u.generatedAt) <= was) return
      const v = view(u, etDay(Date.now()))
      const set = (k: string, s: string) => { const n = el.querySelector(`[data-u="${k}"]`); if (n) n.textContent = s }
      const t = el.querySelector('[data-u="total"]'); if (t) t.innerHTML = v.total.replace(/[^\d,]/g, '').replace(/,/g, '<span class="cm">,</span>')
      set('since', v.since); set('claude', v.claudeSummary)
      el.dataset.generated = u.generatedAt
      // At a glance's row (home/Glance.astro) has the count only, no chart.
      const cal = el.querySelector<HTMLElement>('[data-start]')
      // ponytail: the build's 26 weeks; a day past the build's week waits for the next build.
      cal?.querySelectorAll('i').forEach((t, i) => {
        const d = add(cal!.dataset.start!, i), n = v.claude(d)
        t.style.setProperty('--v', n ? String(n) : '0')
        t.classList.toggle('t', d === v.today)
      })
    })
    .catch(() => {})
}
