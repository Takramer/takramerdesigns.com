import { sky, pin } from './sky'
for (const el of document.querySelectorAll<HTMLElement>('.now[role=group]')) {
  const clock = el.querySelector<HTMLElement>('.sunclock')!, d = clock.dataset
  const line = el.querySelector<HTMLElement>('.now-l')!, t = el.querySelector<HTMLElement>('.now-t')!
  pin(sky())
  clock.querySelector('svg')?.setAttribute('aria-hidden', 'true') // the group's label gives the time; the map's own label names sunrise
  const read = () => {
    if (!d.now) return
    t.textContent = d.now; t.setAttribute('datetime', d.now)
    el.setAttribute('aria-label', `Charlotte now: ${d.now}`)
    line.hidden = false
  }
  new MutationObserver(read).observe(clock, { attributeFilter: ['data-now'] })
  read()
}
