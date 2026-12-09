import { UNPUBLISHED, type Top } from './projects'

// Websites: full sites for conceptual companies. Each entry is a row in /work's archive and a page at
// /websites/<slug>. Facts on Farhold come from the demo's own source and build notes.
export interface Shot { file: string; cap: string; alt: string; video?: string }
export interface Block { id: string; h: string; p: string; rows: Shot[][] }
export interface Site {
  slug: string; name: string; demo: string; file: string; alt: string; line: string; tools: string
  title: string; description: string; lede: string; facts: [role: string, year: string, made: string, client: string]
  tour: Shot; blocks: Block[]; credit: string
  top?: Top // the 60-second top under the facts, as on a study (4 December)
  card?: { pic: string; video: string } // the film its card plays and its first frame (as a study's card, Part 17)
}

const tour: Shot = { file: 'websites/farhold-tour.jpg', video: '/clips/farhold-tour.mp4', cap: 'The site in 26 seconds', alt: 'A film of the demo in a browser window: the hero, the ship dragged around and taken apart, then a jump in the footer.' }
const s = (name: string, cap: string, alt: string, video?: string): Shot => ({ file: `websites/farhold-${name}.jpg`, cap, alt, video })

const a_ = (name: string, cap: string, alt: string): Shot => ({ file: `websites/advent-${name}.jpg`, cap, alt })

const ALL: Site[] = [{
  slug: 'farhold',
  name: 'Farhold',
  demo: '/websites/farhold/live/',
  file: 'websites/farhold.jpg',
  alt: 'The Farhold demo, a conceptual shipyard, in a browser window over a blurred orange planet: a white and red ship with a ring around its hull crosses a black star field beside the headline Go where the light is late.',
  line: 'A concept shipyard and its ship. Spin it, open it deck by deck, and jump between planets in the footer.',
  tools: 'Blender, three.js, GLSL',
  title: 'Farhold: a 3D shipyard website | Thomas Kramer',
  description: 'Farhold, a made-up shipyard, and its ship, the Tern: a website by Thomas Kramer, modeled in Blender and built with three.js and GLSL.',
  // The 60-second top (Thomas, 4 December), from this page's own words; the lede keeps what it does not say.
  lede: 'Farhold is a made-up shipyard and the Tern is its one ship. I modeled it in Blender and built every page around it.',
  top: { problem: 'I wanted to see how far a single 3D object could carry a whole site.', call: 'One scene, one light: the cursor is the sun, and the ship turns, opens part by part and jumps between six planets.', tradeoff: 'Fewer streaks of light on smaller screens, so the same scene runs on desktop, tablet and phone.', result: 'A jump of up to 6,400 streaks whose light peaks once, inside the WCAG flash limit.' },
  facts: ['Design, 3D, code', '2026', 'Blender, three.js, GLSL', 'Concept'],
  tour,
  // Part 17 (Thomas: "farhold should be footer jumps only that loops"): the footer's jump, Oru to Nacre, cut to the
  // page with no browser (Part 12), its 1.6 page set in 3:2 by a soft blurred band of its own top and bottom rows.
  card: { pic: 'websites/farhold-jump-card.jpg', video: '/clips/farhold-jump-card.mp4' },
  blocks: [
    {
      id: 'ship', h: 'The ship',
      p: 'One scene, one light. The cursor is the sun, so the ship’s shadows and reflections follow it, and the arrow keys move it too.',
      rows: [[tour]],
    },
    {
      id: 'apart', h: 'Cutaway',
      p: 'A drag turns the ship all the way around. Nine views open it up: the whole ship, jump drive, bridge, quarters, decks, fuel, cargo, reactor, and every part pulled apart.',
      rows: [
        [s('cutaway', 'The cutaway', 'The cutaway section: the ship in 3D, pulled into its ring, decks, tanks and engines, beside a list of nine views and its measurements.')],
        [s('drive', 'The jump drive', 'The cutaway on the jump drive: the raised ring and its housing lit on the ship, beside the list of views.'), s('quarters', 'The quarters', 'The cutaway on the quarters: the crew cabins opened up inside the hull, beside the list of views.')],
        [s('decks', 'The decks', 'The cutaway on the decks: the ship sliced open to show its floors, beside the list of views.'), s('fuel', 'The fuel', 'The cutaway on the fuel tanks, between the reactor and the cargo, beside the list of views.')],
      ],
    },
    {
      id: 'jump', h: 'The jump',
      p: 'The footer flies the ship to six planets. A jump runs 5.2 seconds: charge, stretch, punch, tunnel, arrival. Up to 6,400 streaks of light draw in the same renderer, and the light peaks once, inside the WCAG flash limit.',
      rows: [
        [s('jump', 'The jump', 'The ship flies through its glowing jump ring as stars stretch into blue and white lines around it.', '/clips/farhold-jump.mp4')],
        [s('footer', 'The footer', 'The footer: the ship holds above the curved blue horizon of Calder IV, under the sitemap and a letter signup.')],
      ],
    },
    {
      id: 'sizes', h: 'Every size',
      p: 'The same scene runs on desktop, tablet and phone, with fewer streaks on smaller screens. The list of parts works from the keyboard.',
      rows: [[s('devices', 'Desktop and phone', 'The hero in a browser window beside a phone showing the jump, both standing on one baseline.'), s('menu', 'The menu', 'The full-screen menu: Cutaway, Voyages, Yard and Journal in large type over a rising planet, beside a line drawing of the ship.')]],
    },
  ],
  credit: 'Set in Anybody, Format 1452 and Mourier.',
}, {
  // ponytail: stills are plain captures of the live demo; swap in mockups and a film at final capture.
  // Back on the site 7 December (Thomas); its /work card is `file`, the hero flat at 3:2, 2x.
  slug: 'advent',
  name: 'The Advent Cabinet',
  demo: 'https://websites.takramer.workers.dev/advent/',
  file: 'websites/advent.jpg',
  alt: 'The Advent Cabinet demo: a 3D village square at night under snow, a lit tree in the middle, felt bunting across the top and the title in white letters with a red shadow.',
  // A card's line is its first sentence, as short as the others' (7 December: the old one took two lines at
  // 1440 and three at 390), in the description's own words.
  line: 'A cabinet of 25 drawers with a toy in each. Above it, a village square in 3D.',
  tools: 'three.js, WebGL, canvas, SVG',
  title: 'The Advent Cabinet: a holiday website | Thomas Kramer',
  description: 'The Advent Cabinet, a holiday website by Thomas Kramer: a 3D village square, then a cabinet of 25 drawers with a toy in each.',
  // The 60-second top (7 December), as Farhold's, only from this page's own words; the lede keeps what it does
  // not say. The page names no problem, so that line is the idea, its first sentence. A concept has no
  // trade-off of its own on the page, so that line says what it is, as the Megapack deck's does; the result is
  // the toys' own line.
  lede: "The site opens on a village square at night, where people skate, shop and build snowmen, and you can pack a snowball and throw it. Scroll and the cabinet doors swing open. Each drawer holds a toy.",
  top: { problem: 'An advent calendar with toys instead of chocolate.', call: 'Every drawer a different toy, all on one set of paper tags, so 25 toys read as one cabinet.', tradeoff: 'A concept, with no client.', result: 'What you make leaves the drawer: your scarf ends up on a snowman, your ornaments on the village tree.' },
  facts: ['Design, motion, code', '2026', 'three.js, WebGL, canvas, SVG', 'Concept'],
  tour: { file: 'websites/advent-tour.jpg', cap: 'The village at night', alt: 'The hero: a 3D village square at night with timber houses, a lit tree, a skating pond and market stalls under falling snow.' },
  blocks: [
    { id: 'town', h: 'The village', p: 'A three.js scene: skaters on the pond, a market, a clock tower, string lights and snow that drifts and settles. Drag in the snow to pack a snowball, then throw it.',
      rows: [[a_('hero', 'The village at night', 'The hero: a 3D village square at night with a lit tree, a skating pond, market stalls and felt bunting across the top.')],
        [a_('square', 'The square', 'Close on the square: timber houses with a clock tower, a lit tree, skaters, a snowball, market stalls and a dog on a walk.')]] },
    { id: 'cabinet', h: 'The cabinet', p: "The page pins while you scroll and the doors swing open. A drawer opens on its day, and the tally on the door counts the ones you've opened.",
      rows: [[a_('doors', 'The doors opening', 'The cabinet with its doors half open, a wreath on the left door and a note on the right.'), a_('cabinet', 'Open', 'The cabinet fully open: 25 numbered wooden drawers with brass card holders and a tally card on the left door.')]] },
    { id: 'toys', h: 'The toys', p: "Every drawer is a different toy: shake a snow globe, ice a cookie, blow a glass ornament, lay track for a train. They share one set of paper tags, so 25 toys read as one cabinet. What you make leaves the drawer: your scarf ends up on a snowman, your ornaments on the village tree.",
      rows: [
        [a_('globe', 'Day 1: snow globe', 'A 3D snow globe with a village and a moon inside, on a wooden base with a red stitched band.'), a_('gingerbread', 'Day 3: gingerbread', 'A gingerbread cookie on parchment with bowls of icing below it.')],
        [a_('ornament', 'Day 19: glass ornament', 'A red glass ornament glowing hot on the end of a blowpipe, with colour swatches below.'), a_('train', 'Day 20: toy train', 'A wooden toy train track laid on a green felt mat.')],
        [a_('tree', 'Day 22: tree trimming', 'A paper Christmas tree with warm lights against striped wallpaper, ready for ornaments.'), a_('eve', 'Day 24: Christmas Eve', 'A brick shop front at night with a figure in a scarf, snow falling and a toy train passing.')],
      ] },
    { id: 'mantel', h: 'The mantel', p: 'The footer is a fireplace. Each felt stocking is a link.',
      rows: [[a_('mantel', 'The mantel', 'A brick fireplace with a fire and four felt stockings, each labelled with a link.')]] },
  ],
  credit: 'Set in Caprasimo and Atkinson Hyperlegible Next.',
}]
// A site in UNPUBLISHED (projects.ts) keeps its data and builds no page.
export const WEBSITES = ALL.filter((w) => !UNPUBLISHED.includes(w.slug))
