// Start the 2.3 MB model now, beside the scripts, unless the page will not draw it (?nogl or no WebGL 2).
if (!new URLSearchParams(location.search).has('nogl') && 'WebGL2RenderingContext' in window) {
  document.head.append(Object.assign(document.createElement('link'), { rel: 'preload', as: 'fetch', href: 'models/tern.glb', crossOrigin: 'anonymous' }));
}
const hero = document.querySelector('.hero');
const footer = document.querySelector('.site-footer');
const cut = document.querySelector('#spec');
const boot = (file, fn, el) => import(file).then((m) => m[fn](el)).catch((e) => console.error(file, e));
boot('./menu.js', 'initMenu');
cut && boot('./cutaway.js', 'initCutaway', cut);
// The poster is a lit ship at t = 0 (§9.11), so the copy's intro starts now instead of waiting for three.js and the model.
const quiet = new URLSearchParams(location.search).has('still') || matchMedia('(prefers-reduced-motion: reduce)').matches;
hero?.classList.add('is-ready', quiet ? 'is-quiet' : 'is-intro');
hero && Promise.all([import('./hero.js'), document.fonts.ready]).then(([m]) => m.initHero(hero)).catch((e) => console.error('hero.js', e));
footer && boot('./footer.js', 'initFooter', footer);
