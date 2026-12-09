// Bar and menu (direction-v2 §4). One native <dialog> at every width: the browser gives the focus trap,
// the inert page and Esc; this file adds the planet-rise timing, M, arrow keys and the bar's scroll states.
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const typing = (el) => el?.closest?.('input, textarea, select, [contenteditable="true"]');

export function initMenu() {
  const bar = document.querySelector('[data-bar]'), dlg = document.getElementById('menu');
  if (!bar || !dlg) return;
  const openBtn = bar.querySelector('.menu-btn'), closeBtn = dlg.querySelector('.menu-close');
  const links = [...dlg.querySelectorAll('.menu-links a')], fig = dlg.querySelector('.menu-fig');
  const globe = dlg.querySelector('.menu-globe'), state = dlg.querySelector('[data-planet-name]');
  let timer = 0;

  const markCurrent = () => {
    let best = null, most = 0;
    for (const a of links) {
      const id = a.hash.slice(1), el = id && document.getElementById(id);
      if (!el) continue;
      const r = el.getBoundingClientRect(), seen = Math.min(r.bottom, innerHeight) - Math.max(r.top, 0);
      if (seen > most) { most = seen; best = a; }
    }
    for (const a of links) {
      a === best ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
    }
  };
  function open() {
    if (dlg.open) return;
    clearTimeout(timer); timer = 0;
    // ponytail: footer.js writes the planet name to <html data-planet>; Calder IV until it does.
    if (document.documentElement.dataset.planet) state.textContent = document.documentElement.dataset.planet;
    markCurrent();
    hovered = null; delete fig.dataset.zone;
    dlg.classList.remove('is-out');
    dlg.showModal();
    dlg.scrollTop = 0;   // a scrolled close must not reopen scrolled
    links[0].focus({ preventScroll: true });
    dlg.getBoundingClientRect();   // commit the start state so the rise transitions
    dlg.classList.add('is-in');
  }
  function close(after) {
    if (!dlg.open || timer) return;
    dlg.classList.remove('is-in'); dlg.classList.add('is-out');
    timer = setTimeout(() => {
      timer = 0; dlg.close(); dlg.classList.remove('is-out');
      if (after) after(); else openBtn.focus();
    }, reduced() ? 200 : 300);
  }

  openBtn.addEventListener('click', open);
  closeBtn.addEventListener('click', () => close());
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });   // Esc runs the same exit
  // Chrome closes on a second Esc without firing cancel; clear the states so the next open still rises.
  dlg.addEventListener('close', () => { if (!dlg.open) { clearTimeout(timer); timer = 0; dlg.classList.remove('is-in', 'is-out'); } });
  dlg.addEventListener('click', (e) => {
    const a = e.target.closest('a[href]');
    if (a) {
      if (a.origin !== location.origin || a.pathname !== location.pathname) return;   // another page: let the browser go
      e.preventDefault();
      const target = a.hash.length > 1 && document.querySelector(a.hash);
      close(() => {
        if (!target) { if (!a.hash) scrollTo(0, 0); openBtn.focus(); return; }
        target.scrollIntoView();
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        target.focus({ preventScroll: true });
        history.replaceState(null, '', a.hash);
      });
      return;
    }
    if (e.target.closest('button')) return;
    const g = globe.getBoundingClientRect();   // outside the planet's circle is the backdrop
    if (Math.hypot(e.clientX - (g.left + g.width / 2), e.clientY - (g.top + g.height / 2)) > g.width / 2) close();
  });
  // The drawing lights a zone on hover or keyboard focus only: the focus that comes with a mouse open stays dark.
  let hovered = null;
  const zone = () => {
    const a = hovered || links.find((l) => l.matches(':focus-visible'));
    if (a) fig.dataset.zone = a.dataset.zone; else delete fig.dataset.zone;
  };
  for (const a of links) {
    a.addEventListener('pointerenter', () => { hovered = a; zone(); });
    a.addEventListener('pointerleave', () => { hovered = null; zone(); });
    a.addEventListener('focus', zone); a.addEventListener('blur', () => setTimeout(zone));
  }
  // Back from a page reached with the sheet open: the restored page must not show it open.
  addEventListener('pageshow', (e) => {
    if (e.persisted && dlg.open) { dlg.classList.remove('is-in', 'is-out'); dlg.close(); }
  });
  dlg.addEventListener('keydown', (e) => {
    const live = links.filter((l) => l.hasAttribute('href'));   // Yard and Journal are placeholders and take no focus
    const i = live.indexOf(document.activeElement), n = live.length;
    const to = { ArrowDown: i < 0 ? 0 : i + 1, ArrowUp: i < 0 ? n - 1 : i - 1, Home: 0, End: n - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    live[(to + n) % n].focus();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'm' && e.key !== 'M') return;
    if (e.altKey || e.ctrlKey || e.metaKey || typing(e.target)) return;
    e.preventDefault();
    dlg.open ? close() : open();
  });

  // Bar: solid past 8 px, hides going down, shows going up 4 px, always hidden over the footer's jump.
  let lastY = scrollY, overFooter = false;
  const onScroll = () => {
    const y = scrollY, d = y - lastY;
    bar.classList.toggle('is-solid', y > 8);
    if (overFooter || (d > 0 && y > 56)) bar.classList.add('is-hidden');
    else if (d <= -4 || y <= 56) bar.classList.remove('is-hidden');   // y: an instant jump to the top from the footer must bring it back
    if (Math.abs(d) >= 4 || overFooter) lastY = y;
  };
  const footer = document.querySelector('.site-footer');
  if (footer) new IntersectionObserver((es) => { overFooter = es[es.length - 1].intersectionRatio >= 0.4; onScroll(); }, { threshold: [0, 0.4, 1] }).observe(footer);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  if (new URLSearchParams(location.search).has('menu')) open();
}
