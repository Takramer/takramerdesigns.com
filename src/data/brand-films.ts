// The brand gradient films (films/gradients/, Thomas 19 December: "the other 3 can be put on my portfolio site").
// A card for one of these brands plays its film edge to edge, no mat, over the film's first frame as the still,
// so nothing swaps when it starts. The film keeps a little grain; Card's grain layer adds the rest.
// Praxis (19 December) plays on /work's Product row; its ring is drawn flat, like the app's ring chart.
// Three cuts, picked by site.js from the film's drawn width: each cut serves up to its own width: small to 1080
// device px, video to 1600, large above (a /work card on a 4K screen at 2x draws 1752).
export const BRAND_FILM: Record<string, { video: string; small: string; large: string; pic: string; credit?: [string, string] }> = {
  'healthy-campus-week': { video: '/clips/healthy-campus-week-film-card.mp4', small: '/clips/healthy-campus-week-film-card-1080.mp4', large: '/clips/healthy-campus-week-film-card-1920.mp4', pic: 'films/healthy-campus-week.jpg' },
  'love-your-body-week': { video: '/clips/love-your-body-week-film-card.mp4', small: '/clips/love-your-body-week-film-card-1080.mp4', large: '/clips/love-your-body-week-film-card-1920.mp4', pic: 'films/love-your-body-week.jpg' },
  praxis: { video: '/clips/praxis-film-card.mp4', small: '/clips/praxis-film-card-1080.mp4', large: '/clips/praxis-film-card-1920.mp4', pic: 'films/praxis.jpg' },
  operationshero: { video: '/clips/operationshero-film-card.mp4', small: '/clips/operationshero-film-card-1080.mp4', large: '/clips/operationshero-film-card-1920.mp4', pic: 'films/operationshero.jpg' },
}

// The device films (films/proof-blender/film.sh, Thomas 19 December: "Add grace one to demo site"; Nydex and The Flavor Scroll the same day): the site on a
// display, head on, in a real Safari frame. Same three cuts and first-frame still as above; their grain is in the
// film, so Card adds none. CRF 22, not 24: the page's small type stays crisp.
const cover = (slug: string) => ({ video: `/clips/${slug}-cover.mp4`, small: `/clips/${slug}-cover-1080.mp4`, large: `/clips/${slug}-cover-1920.mp4`, pic: `films/${slug}.jpg` })
export const DEVICE_FILM: typeof BRAND_FILM = {
  // 21 December (films/final.sh): the concepts, the deck and two sites; 22 December: two tools, by their slug in tools.json. They win over a study's or site's older card film.
  // Farhold's display plays only its footer, text and all, jumping there and back, 16 s (films/capture/farhold-jump.mjs). It was full frame, with no display, for one day: a misreading.
  ...Object.fromEntries(['robinhood-live-activities', 'uber-widgets', 'learnai', 'megapack-sales-deck', '8x-life', 'optimus', 'lego', 'leafturn', 'glass-controls'].map((s) => [s, cover(s)])),
  farhold: { video: '/clips/farhold-site.mp4', small: '/clips/farhold-site-1080.mp4', large: '/clips/farhold-site-1920.mp4', pic: 'films/farhold.jpg' },
  'grace-one-church': { video: '/clips/grace-one-film-card.mp4', small: '/clips/grace-one-film-card-1080.mp4', large: '/clips/grace-one-film-card-1920.mp4', pic: 'films/grace-one-church.jpg' },
  nydex: { video: '/clips/nydex-device-card.mp4', small: '/clips/nydex-device-card-1080.mp4', large: '/clips/nydex-device-card-1920.mp4', pic: 'films/nydex.jpg',
    // The skyline behind the display is a CC BY-SA 4.0 photo (films/plates/CREDITS.md): its credit shows under the hero.
    credit: ['Skyline photo: Christian David, CC BY-SA 4.0, via Wikimedia Commons', 'https://commons.wikimedia.org/wiki/File:Midtown_Manhattan_skyline_from_the_One_World_Observatory,_New_York_City.jpg'] },
  'the-flavor-scroll': { video: '/clips/flavor-scroll-device-card.mp4', small: '/clips/flavor-scroll-device-card-1080.mp4', large: '/clips/flavor-scroll-device-card-1920.mp4', pic: 'films/the-flavor-scroll.jpg' },
  // The app's own film playing on a MacBook Pro at dusk, a lake behind, a printed filing with one line underlined beside it, 15 s
  // (films/scenes/underline.py b; Thomas, 26 December). Until then it was the bare screen, one 2400 px file for every width.
  underline: cover('underline'),
  advent: { video: '/clips/advent-cover.mp4', small: '/clips/advent-cover-1080.mp4', large: '/clips/advent-cover-1920.mp4', pic: 'films/advent.jpg' }, // on a MacBook Pro among Christmas lights, snow falling, 12 s (films/scenes/advent.py)
  'good-word': { video: '/clips/good-word-film-card.mp4', small: '/clips/good-word-film-card-1080.mp4', large: '/clips/good-word-film-card-1920.mp4', pic: 'films/good-word.jpg' }, // the app on a phone in a mossy glade, camera locked, 20 s (films/ultra/film.sh)
}
