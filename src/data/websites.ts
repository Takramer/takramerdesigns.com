import { UNPUBLISHED, type Top } from './projects'

// Websites: full sites for conceptual companies. Each entry is a row in /work's archive and a page at
// /websites/<slug>. Facts on Farhold come from the demo's own source and build notes.
export interface Shot { file: string; cap: string; alt: string; video?: string; small?: string; large?: string }
export interface Block { id: string; h: string; p: string; rows: Shot[][] }
export interface Site {
  slug: string; name: string; demo: string; file: string; alt: string; line: string; tools: string
  title: string; description: string; lede: string; facts: [role: string, year: string, made: string, client: string]
  tour?: Shot; blocks: Block[]; credit: string
  top?: Top // the 60-second top under the facts, as on a study (4 December)
  card?: { pic: string; video: string } // the film its card plays and its first frame (as a study's card, Part 17)
  cta?: string // the demo button's words; Live demo unless set (8x.life reads Demo site, Thomas 17 December)
}

const s = (name: string, cap: string, alt: string, video?: string): Shot => ({ file: `websites/farhold-${name}.jpg`, cap, alt, video })

const a_ = (name: string, cap: string, alt: string): Shot => ({ file: `websites/advent-${name}.jpg`, cap, alt })

const x8 = (name: string, cap: string, alt: string, video?: string): Shot => ({ file: `websites/8x-life/${name}.jpg`, cap, alt, video })

const op = (name: string, cap: string, alt: string): Shot => ({ file: `websites/optimus/${name}.jpg`, cap, alt })

const lg = (name: string, cap: string, alt: string): Shot => ({ file: `websites/lego/${name}.jpg`, cap, alt })

const coverFilm = (slug: string, cap: string, alt: string): Shot => ({ file: `films/${slug}.jpg`, video: `/clips/${slug}-cover.mp4`, small: `/clips/${slug}-cover-1080.mp4`, large: `/clips/${slug}-cover-1920.mp4`, cap, alt })

const ALL: Site[] = [{
  // An unofficial concept (finished 1 January 2027). Facts from the site's own source and notes, `optimus/` in takramerdesigns-files: docs/copy.md, tesla-system.md and film-breakdown.md.
  // Its cover is a stack: the site's own hands rendered wider than the screen, so the arms pass in front of the display's frame (optimus/blender/cover_lay.py there).
  slug: 'optimus',
  name: 'Optimus',
  demo: 'https://optimus.takramer.workers.dev/wild',
  file: 'websites/optimus/wild-hero.jpg',
  alt: 'The Optimus concept site: a robot hand and a human hand almost touch over the bright edge of the Earth, under the title Optimus and two buttons.',
  line: 'An unofficial launch site for Tesla’s robot, about the people it helps.',
  tools: 'Blender, React, GSAP',
  title: 'Optimus: a concept launch site | Thomas Kramer',
  description: 'An unofficial launch site for Tesla’s Optimus Gen 3 by Thomas Kramer: two versions of one page, and a robot hand that comes apart as you scroll.',
  lede: 'Two hands, almost touching. One of them is a robot’s. This is the page I’d want to order Optimus from, designed and built on my own, with no link to Tesla.',
  top: { problem: 'A robot launch can turn into a list of parts. I wanted the page to be about who it helps.', call: 'Open on Michelangelo’s Creation of Adam, with Optimus as Adam and a person’s hand reaching for it.', tradeoff: 'Tesla’s film never shows the inside of the hand. What you see comes from its patent filings, so a real one may differ.', result: 'Two versions of one page, both live. A switch at the foot swaps them.' },
  facts: ['Design, 3D, code', '2026', 'Blender, React, GSAP, Tailwind, Claude Code', 'Concept, not affiliated with Tesla'],
  blocks: [
    {
      id: 'hands', h: 'Two hands',
      p: 'Tesla showed Optimus Gen 3 in a film on December 31, and I went through it shot by shot to learn the robot: satin champagne metal, a smoky black glove, three clear steps in every finger.\n\nThe pose is the Creation of Adam, and the finger angles are measured off the fresco. I modeled the hand in Blender and set the two over the edge of the Earth at sunrise. The sky is from a real day, December 5, 2025: the bright stars sit where they were, and the orange dot is Mars.',
      rows: [
        [coverFilm('optimus', 'The hand opens as you scroll', 'The Optimus concept site on a desktop display in space. A robot arm and a human arm reach past both sides of the screen and almost touch. The robot’s shells fly off, its motors and cables show, and a spark between the two fingertips fills the picture with light.')],
        [op('wild-hands', 'Before the shells come off', 'The robot’s arm on the left and the human arm on the right, almost touching over the bright edge of the Earth, beside the words Fifty actuators. One motion.')],
      ],
    },
    {
      id: 'teardown', h: 'The teardown',
      p: 'Scroll and the hand comes apart: skin, then shells, then the motors and cables that move it. Labels name each part as it passes.\n\nThe patent filings say what goes where. The motors sit in the forearm in an oval. Their cables leave it as a flat stack and turn upright at the wrist. Each finger joint is two curved faces that roll on each other, held together by a thin strip.\n\nAt the end a spark jumps between the two fingertips. It’s a real light in the same 3D scene, so it lands on the steel and the skin before it opens onto the next room.\n\nIf you’ve asked your device for less motion, the scene becomes two pictures: shells on and shells off.',
      rows: [
        [op('wild-teardown', 'Shells off', 'The robot hand with its skin and shells removed: steel fingers, a wrist full of cables and a forearm packed with small motors, against blurred gold lights, with labels for the tendon-driven wrist and the tactile fingertips.')],
        [op('wild-forearm', 'The forearm', 'Close on the forearm: rings of slim steel motors with brass fittings, cables running up to the wrist.'), op('wild-wrist', 'The wrist and palm', 'Close on the wrist and palm: flat cables fan into steel finger bones, with a label reading 22 Degrees of Freedom.')],
        [op('wild-spark', 'The spark', 'The bare steel hand and the human hand with a bright point of light between their fingertips, lighting both.')],
      ],
    },
    {
      id: 'versions', h: 'Mild and Wild',
      p: 'Mild is close to what Tesla could ship. I measured its site on a desktop and a phone, from the menu bar to the gaps between sections, and built to those numbers. Some of its video is cut from Tesla’s film.\n\nWild is where I’d take it: darker, larger, and moving as you scroll. Both are laid out again for a phone. A switch at the foot of the page swaps the two and keeps your place, so you can compare them.',
      rows: [[op('mild-home', 'Mild', 'The Mild version: a white page headed Hands that feel, with the two hands over Earth beside a list of skin, shells, actuators and joints.'), op('wild-apart', 'Wild', 'The Wild version of the same scene: the two hands fill the screen, large and close, over Earth and blurred gold lights.')], [op('phones', 'On a phone', 'Four phone screens: the two hands over Earth and the bare steel forearm in Wild, then the opening film and the home order card in Mild.')]],
    },
    {
      id: 'help', h: 'Who it helps',
      p: 'Every line had to pass one test: would a tired parent, a warehouse picker or a firefighter be glad to read it? If the person dropped out of the picture, the line was rewritten.\n\nSo Optimus takes the lifting so your back doesn’t, goes into the rubble before the rescue crew and carries the groceries in.',
      rows: [
        [op('wild-beyond', 'First in', 'The robot kneels in a collapsed building and shines a flashlight into the rubble, over the words First in. So the crew comes home.')],
        [op('mild-jobs', 'A card for each job', 'A row of large cards in Mild, the first a shop where the robot stacks oranges, each with one figure and a button of its own.'), op('wild-academy', 'The Academy', 'Robots practice in a mock kitchen: one stacks teacups while others sweep, fold and reach for a shelf, over the words Still learning.')],
      ],
    },
    {
      id: 'order', h: 'Ordering one',
      p: 'Tesla sells a home battery online with the price in the form, and asks large sites to get in touch. The order form works the same way. A home sees a price and can order up to nine. Ten or more is a business order, with a quote. A public agency gets a person to talk to instead.\n\nFigures that Tesla has not published are marked as projected. Nothing is sent and no payment is taken.',
      rows: [[op('order', 'The order form', 'The order form: the robot hanging towels in a sunlit kitchen on the left, and on the right Optimus for Your Home with a choice of residential, commercial, industrial or government, the number of units, a projected price and a blue Order 1 Optimus button.'), op('order-gov', 'For a fire department', 'The same form set to Government: the robot loads air tanks onto a fire truck, beside questions about the program and team, and the three steps that come next.')]],
    },
  ],
  credit: 'Set in Inter. The human arm starts from a free Blender Studio mesh. Some video in Mild is from Tesla’s Optimus film, © Tesla. Unofficial: not made or endorsed by Tesla.',
}, {
  // An unofficial concept (31 December). Facts from the site's own pages, .scratch/tapp/brief.md and tapp/x-post/posts.md.
  slug: 'lego',
  name: 'LEGO Shop',
  demo: 'https://lego.takramer.workers.dev',
  file: 'websites/lego/hero.jpg',
  alt: 'The LEGO Shop concept: the words What will you build next? beside a castle set on a wall of yellow bricks, under a menu built from bricks.',
  line: 'An unofficial LEGO.com where the page itself is built from bricks.',
  tools: 'Blender, HTML, CSS, JavaScript',
  title: 'LEGO Shop: a concept store built from bricks | Thomas Kramer',
  description: 'An unofficial LEGO.com by Thomas Kramer where the walls, menu and buttons are rendered from real LEGO parts, with a factory for building a minifigure.',
  lede: 'LEGO.com sells bricks but isn’t made of any. So I designed and built one that is, from the walls and the menu down to the buttons. It’s a concept, with no link to the LEGO Group.',
  top: { problem: 'The store for a building toy is made of plain white panels.', call: 'Build the page the way you’d build a set, so the store feels like the toy it sells.', tradeoff: 'The cards that sell a set stay plain, so the set is the loudest thing on them.', result: 'A home page, a product page and a working Minifigure Factory. Nothing is for sale.' },
  facts: ['Design, 3D, code', '2026', 'Blender, LDraw, HTML, CSS, JavaScript, Claude Code', 'Concept, not affiliated with the LEGO Group'],
  blocks: [
    {
      id: 'bricks', h: 'Built from bricks',
      p: 'The first version had parts drawn by hand, and they looked drawn. So every one was replaced with a part LEGO makes, rendered in Blender from the LDraw parts library.\n\nEach part is rendered once in grey, as light, shine and print. The page adds the color, so one small file can be any LEGO color. That’s how you can pick an age and watch the whole wall change while a new set builds itself from the bottom up.',
      rows: [
        [coverFilm('lego', 'The site, in a world built from the same bricks', 'The LEGO Shop concept in a browser on a desktop display that stands in a brick-built scene, with Darth Vader, Yoda, a dog and a knight along the front. An age button swaps the castle for a taxi, Star Wars jumps to Hoth tile by tile, the flowers dance, and a Technic car drives up close while the minifigures watch.')],
        [lg('colour', 'Pick a color', 'A row of bricks in every color under Got a favorite color? with yellow raised, and three sets below drawn in grey with only their yellow parts colored.')],
      ],
    },
    {
      id: 'moves', h: 'Moves like the real thing',
      p: 'Parts only move the way the real ones can. The menu is a LEGO garage door, and its slats roll down in their grooves. The tabs inside it click onto studs on the side of a wall.\n\nThe footer links are stickers, each on a brick of its own. Some went on a little crooked, as they do when you put them on yourself.',
      rows: [[lg('menu', 'The menu, rolled down', 'The Shop menu open: colored tiles for themes, age and price on a grey rack, a long list of themes, a minifigure builder holding a wrench, and the red slats of a garage door along the bottom edge.'), lg('footer', 'The footer', 'The footer: a wall of red bricks with each link on a small white sticker, some tilted slightly.')]],
    },
    {
      id: 'worlds', h: 'A world for each theme',
      p: 'The big themes each get a place of their own instead of another row of cards. Star Wars is a mosaic of round tiles, and when you jump to Hoth the new planet builds itself tile by tile. Botanicals has flowers climbing the wall that dance when you play a song. Technic has gears set at real LEGO spacing and a Koenigsegg you can take for a test drive.',
      rows: [
        [lg('space', 'Star Wars, after the jump to Hoth', 'The Star Wars section: Darth Vader, an AT-ST and the Death Star in front of Hoth, its white snow and night sky made of round tiles.')],
        [lg('garden', 'Botanicals, with the music on', 'The Botanicals section: potted plants and water lilies built from bricks in front of a blue wall, with big brick flowers swaying on vines beside the windows.'), lg('works', 'Technic, on a test drive', 'The Technic section: a black and orange Koenigsegg faces you in the middle of its test drive, under a row of meshing gears and beside a red motorcycle and a model of the planets.')],
      ],
    },
    {
      id: 'factory', h: 'The Minifigure Factory',
      p: 'Build your own figure. A crane swaps the hair, a dog runs off with the legs and a gull drops in the accessories. Heads only turn and arms only swing at the shoulder, as on a real one.',
      rows: [[lg('maker-top', 'The factory', 'The Minifigure Factory: a figure with long red hair and blue overalls stands on a brick factory floor beside a picker for heads, hats, torsos, legs and accessories, with a name field below.')]],
    },
    {
      id: 'product', h: 'The product page',
      p: 'It’s hard to tell how big a set is from a photo. So the page for the Hubble Space Telescope draws it beside a minifigure at about the same scale, with the height and length marked.\n\nYou can also slide to build it up piece by piece before you decide.',
      rows: [[lg('hubble-top', 'Slide to build', 'The Hubble Space Telescope product page: the finished model on a dark brick wall above a yellow slider marked Slide to build, beside its price and details.'), lg('hubble-size', 'Will it fit on the shelf?', 'The telescope drawn to scale beside a tiny minifigure: 12.5 inches high and 15 inches long against 1.6 inches.')]],
    },
    {
      id: 'phone', h: 'On a phone',
      p: 'The age buttons keep to one row, the themes stack one above the other, and the colors split onto two shelves.',
      rows: [[lg('phones', 'On a phone', 'Four phone screens: the castle on its yellow wall, the Star Wars mosaic, the color shelves and two minifigures in front of a blue wall.')]],
    },
  ],
  credit: 'Brick and minifigure pictures are rendered from the LDraw parts library, CC BY 4.0, and recolored. Set photos and the logo belong to the LEGO Group. LEGO® is a trademark of that company, which does not sponsor or endorse this site.',
}, {
  slug: 'farhold',
  name: 'Farhold',
  demo: 'https://websites.takramer.workers.dev/farhold/',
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
  // Part 17 (Thomas: "farhold should be footer jumps only that loops"): the footer's jump, Oru to Nacre, cut to the
  // page with no browser (Part 12), its 1.6 page set in 3:2 by a soft blurred band of its own top and bottom rows.
  card: { pic: 'websites/farhold-jump-card.jpg', video: '/clips/farhold-jump-card.mp4' },
  blocks: [
    {
      id: 'ship', h: 'The ship',
      p: 'One scene, one light. The cursor is the sun, so the ship’s shadows and reflections follow it, and the arrow keys move it too.',
      // The cover film opens the page as it opens the card (Thomas, 20 December). Since 22 December it is the footer's jump
      // itself, Oru to Nacre and back (films/capture/farhold-jump.mjs), and it is the page's only film (Thomas, 22 December): the older jump film and the tour are gone.
      rows: [[{ file: 'films/farhold.jpg', video: '/clips/farhold-site.mp4', small: '/clips/farhold-site-1080.mp4', large: '/clips/farhold-site-1920.mp4', cap: 'Oru to Nacre and back', alt: 'A 16 second silent film of the site’s footer on a display, a sandy planet behind it. Under the logo and link columns the ship holds over Oru, an orange planet. The text fades as it flies through its glowing ring into blue and white streaks, then returns over Nacre, an icy planet, and the ship jumps back.' }]],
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
  top: { problem: 'An advent calendar with toys instead of chocolate.', call: 'Every drawer a different toy, all on one set of paper tags, so 25 toys read as one cabinet.', result: 'A concept, with no client. What you make leaves the drawer: your scarf ends up on a snowman, your ornaments on the village tree.' },
  facts: ['Design, motion, code', '2026', 'three.js, WebGL, canvas, SVG', 'Concept'],
  tour: { file: 'websites/advent-tour.jpg', cap: 'The village at night', alt: 'The hero: a 3D village square at night with timber houses, a lit tree, a skating pond and market stalls under falling snow.' },
  blocks: [
    { id: 'town', h: 'The village', p: 'A three.js scene: skaters on the pond, a market, a clock tower, string lights and snow that drifts and settles. Drag in the snow to pack a snowball, then throw it.',
      // The cover film opens the page as it opens the card (Thomas, 20 December).
      rows: [[{ file: 'films/advent.jpg', video: '/clips/advent-cover.mp4', small: '/clips/advent-cover-1080.mp4', large: '/clips/advent-cover-1920.mp4', cap: 'The village at night', alt: 'The Advent Cabinet on a MacBook Pro at night: snow falls on the keyboard, with strings of coloured lights on the snow and on the felt rooflines behind.' }],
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
}, {
  // 8x.life, a take home design exercise 8x set (8x-life-redesign: research/pages/SHARED.md "The client brief").
  // Every figure traces to research/8x-study-notes.md, which names the file each came from. Stills are the demo
  // site at 1440 x 810 and 390 x 844 (17 December), the8x.com and the three early directions from the 8x repo's
  // research/ folder. The film is the demo site at 1440 x 960 and 60 fps, captured frame by frame under a paused
  // page clock (the page wipes rebuilt from its system.css), 3:2 like the card. Since 20 December it starts once the headline is drawn and blends its last 0.6 s back into that frame, 15 seconds. Moved from Studies to
  // Websites on 17 December (Thomas); /studies/8x-life redirects here.
  slug: '8x-life',
  name: '8x.life',
  demo: 'https://8x.takramer.workers.dev',
  cta: 'Demo site',
  file: 'websites/8x-life/stills/home.jpg',
  alt: 'The 8x.life home page at desktop width: skip the cv. show us the work. in large lowercase type with a blue hand drawn circle round work, a short line on ten open roles, and tilted video stills of the team along the bottom.',
  line: 'A careers site that answers one candidate question per page.',
  tools: 'HTML, CSS, GSAP, Rough.js',
  title: '8x.life: a careers site redesign | Thomas Kramer',
  description: 'A take home design task from 8x: redesign its careers site in the style of e2.vc. Seven pages by Thomas Kramer, one for each question a candidate asks.',
  lede: '8x gave me a take home design task. Redesign 8x.life, its careers site, in the style of e2.vc, so that the right people want to work there and the wrong people have a reason to opt out.\n\nI read what 8x had published, measured e2 before borrowing from it, and directed Claude Code agents to build seven pages, one for each question a candidate asks before applying.',
  top: {
    problem: 'Type 8x.life and you land on a page for buyers, where the one hiring line sits 8.7 screens down at 2.52:1 contrast.',
    call: 'One page for each question a candidate asks, written from 8x’s own words.',
    tradeoff: 'No invented facts. Where 8x never published pay or a team size, the page says nothing and the gap goes on a list for 8x.',
    result: 'Seven pages on a demo site, each readable with JavaScript off, with the copy cut 30 to 44 percent in a last pass.',
  },
  facts: ['Research, art direction, build with Claude Code', '2026', 'HTML, CSS, GSAP, Rough.js, Cloudflare, Claude Code', 'Design exercise set by 8x'],
  tour: x8('films/reel', 'Home, roles and work on the demo site', 'A 15 second silent film of the 8x.life demo site at desktop width: the home headline with work circled in blue over the team’s video stills; the why 8x exists list, distribution circled as it scrolls in; the roles page, where the product manager row opens into a dark sheet that leads with you do not write the code.; then the work page, where a counter climbs to 250,000+ and a square of dots is drawn out of the field below.', '/clips/8x-life-reel.mp4'),
  card: { pic: 'websites/8x-life/films/reel-card.jpg', video: '/clips/8x-life-reel-card.mp4' },
  blocks: [
    {
      id: 'found', h: 'The hiring line sat 8.7 screens down',
      p: '8x.life answers with a redirect to the8x.com, a page written for buyers. It runs 19.7 screens on a desktop, and on a phone Jobs hides inside the menu.\n\nSo I read what a careful candidate would read, about 40 minutes across 8 of 8x’s domains and all ten role pages. No role lists pay, yet the form asks for your expected salary. Only two of the ten say who you report to. The network figures change from one domain to the next.\n\nEvery fact on the new site comes from 8x’s own pages, so most of the work was moving 8x’s words to where a candidate looks.',
      rows: [
        [{ file: 'films/8x-life.jpg', video: '/clips/8x-life-cover.mp4', small: '/clips/8x-life-cover-1080.mp4', large: '/clips/8x-life-cover-1920.mp4', cap: 'The home page', alt: '8x.life home page on a desktop display: skip the cv, show us the work, with work circled in blue and the team’s video stills sliding past' }],
        [x8('films/reel', 'Home, roles and work on the demo site', 'A 15 second silent film of the 8x.life demo site at desktop width: the home headline with work circled in blue over the team’s video stills; the why 8x exists list, distribution circled as it scrolls in; the roles page, where the product manager row opens into a dark sheet that leads with you do not write the code.; then the work page, where a counter climbs to 250,000+ and a square of dots is drawn out of the field below.', '/clips/8x-life-reel.mp4')],
        [x8('stills/research', 'the8x.com, where 8x.life redirects: its first screen, left, and its one hiring line, 8.7 screens down, right', 'Two screens from the8x.com side by side: on the left its first screen, 250k+ humans. 50+ countries. over THE HUMAN in white on a blue glow; on the right a mostly empty screen with Implications are global and generational, and beside it in faint grey Every open role, at 8x and at partner companies. We’re hiring., next to a black See open roles button.')],
      ],
    },
    {
      // From Thomas's video walkthrough of the site (18 December), edited down in his words.
      id: 'people', h: 'Sell the people, not the output',
      p: '8x.life is about the people behind 8x, so the site puts people first. The headline makes the case: degrees and certificates move too slowly for agentic AI and go out of date fast. What does a degree show that a finished website doesn’t?\n\nI don’t think AI ends work. Photoshop put professional photo editing in everyone’s hands, and it didn’t kill photo editing. It made the people who learned it faster, stronger and more specialized. My design degree didn’t mean I could get great work out of AI right away either. It took me a year with Claude Code and the tools around it to get my skills, workflows and agent loops where I want them, and I still run three or four hours of QA agents on a site like this, because Claude still gets spacing and type hierarchy wrong. Someone has to know the craft and know how to steer the AI.\n\nThat person in the loop is what 8x sells. I think websites will move from selling output and workflow to selling people, so the people behind 8x get a page of their own, and the work page shows how a handful of them support 250,000+ people in 50+ countries.',
      rows: [],
    },
    {
      id: 'pages', h: 'Seven pages, one question each',
      p: 'The menu lists the questions in the order a candidate asks them: what 8x is, how it is run, what I would do, who I would work with, what happens after I apply, what a week is like, and whether there is another way in.\n\nEach page got its own idea, picked for what it has to show. Roles is a ledger where every row opens to its catch, quoted from 8x’s own role page. People prints every name under a phone clip that captions itself as it plays. Hiring is a dry run of the process, down to a 72 hour timer you scroll past.',
      rows: [
        [x8('stills/home', 'Home: what 8x is', 'The home page: skip the cv. show us the work. with work circled in blue, the line AI does the work. We find, train and pay the humans it still needs. Ten roles open. No CV, just a task., and the team’s video stills tilted along the bottom right.')],
        [x8('stills/roles', 'Roles: what I would do', 'The roles ledger with the play engineer row open as a dark sheet: the catch, you ship the whole product yourself. no handoffs, no waiting on another team., with no handoffs marked in blue, then what you own, a drawn weekly report box, four steps to apply and a blue Apply button.'),
          x8('stills/people', 'People: who I would work with', 'The people page: who you’d work with in large type with work circled in blue, beside Ten of us, on why we work here, a tidy up link and the first tilted phone clip stills of the team.')],
        [x8('stills/hiring', 'Hiring: what happens after I apply', 'The hiring page: no cv. a task from the real job. with task circled in blue, the line Apply in about fifteen minutes. The work does the rest., and a blue hand drawn sketch of a crossed out CV beside a ticked task sheet.'),
          x8('stills/work', 'Work: what a week is like', 'The work page: a handful of people run all of this. with a handful circled, 250,000+ in 50+ countries, a square of dots with its top row marked in blue and the note one square is 100 people. the core team is the blue dots., over a field of dots.')],
        [x8('stills/phones', 'On a phone', 'Four phone screens at 390 px wide: company, the human company. with human circled; roles, ten roles. each has a catch. over the role filters and the first rows; hiring, with its drawn CV and task sheet; and refer, other ways in. with three ways in listed.')],
      ],
    },
    {
      id: 'system', h: 'Borrow what e2 does, not how it looks',
      p: 'The brief said to name what e2.vc’s style is doing instead of copying its surface. So I measured e2 first, then listed every move as kept, adapted or left behind, each with its reason.\n\nThe frame stays strict: cream, ink, one blue, one typeface in two voices and a visible four column grid, so the few hand drawn marks read as chosen. The blue is 8x’s own, not e2’s. I left out e2’s intro loader, the cursor labels that hide names until you hover, and anything that keeps content hidden until scripts run.\n\nThe hand drawn marks keep it human. Anthropic and Granola work at the edge of the technology and still draw by hand, which keeps them grounded and personal. The flat SaaS look of the 2010s, all precise shapes and plain colour, stripped the personality out, and brand design has swung back toward imperfection.\n\nThree early directions came before this one. The first one I built, an ink ground with a split flap headline and an ASCII office footer, fought the e2 look and said nothing about the work, so I rebuilt on the e2 system.',
      rows: [
        [x8('stills/directions', 'Three early directions', 'Three first screens side by side, each with the headline skip the cv. show us the work.: Resolution in white capitals on bright blue over dithered team photos; Work order in black on cream beside a grid of team portraits; and The floor in split flap letters on ink over a strip of team photos.')],
        [x8('stills/manifesto', 'Marks that point at one word', 'The home page’s why 8x exists list: ai is changing how the world works. beside a drawn rising line, anyone can build now, so the value is in distribution. with distribution circled in blue, and the jobs will change. they won’t disappear. beside a drawn arc.'),
          x8('stills/curtain', 'One idea in full ink', 'An ink section with a few people. a lot of work. in large cream type and few underlined in blue, above four verticals, one engineering bench. one number each. and a block of drawn tally marks.')],
        [x8('stills/company', 'Drawings carry the structure', 'The company page: verticals. one lead and one metric each. above a blue hand drawn diagram of one vertical lead fanning out to a grid of dots that funnels into one metric, beside three short rows on the lead, the metric and how a new vertical starts.'),
          x8('stills/menu', 'The menu asks the questions', 'The open menu on ink: home, company, roles, people, hiring, work and refer in large lowercase type, people bracketed in blue as the current page, each with its question at the right, such as what would I do? and who would I work with?')],
        [x8('stills/footer', 'The 8x mark, drawn in words', 'The blue footer: skip the cv. show us the work. and a see open roles link at the top left, columns of page and site links at the right, and below them the 8x mark built from rows of small cream words like play engineer and show us the work.')],
      ],
    },
    {
      id: 'build', h: 'Every word shows with JavaScript off',
      p: 'It is plain HTML, CSS and JavaScript on Cloudflare, with no build step. GSAP, Lenis and Rough.js are self hosted. Every animation has a finished state, so with reduced motion or with JavaScript off, every word and image still shows.\n\nI wrote the briefs and the rules. Claude Code agents proposed a direction for each of the four main pages, then built and checked all seven. A check script tests every page at five widths, from 320 to 1920 px, for overflow, broken links, contrast and tap targets under 44 px. The lowest contrast on the site is 5.29:1.\n\nA speed audit of the demo site scored the five pages it measured 95 to 98 on Lighthouse mobile, but three of them missed the 2.5 second budget for the main content to show: home at 2.6, people at 3.0 and hiring at 2.6. The fixes that followed brought people from 4.4 seconds to 2.3, in a local run served compressed the way Cloudflare serves it.',
      rows: [[x8('stills/nojs', 'The work page with JavaScript on, left, and off, right', 'The work page twice: on the left with scripts on, a handful circled in blue and a drawn line from the square of dots; on the right with scripts off, the same headline, 250,000+ and square of dots without the drawn marks.')]],
    },
    {
      id: 'back', h: 'What I would change next time',
      p: 'Nothing here was tested with candidates. The people quotes and captions come from a machine transcript of the team’s clips, so a person still has to check each one against the audio.\n\nThe hand in ends with a list for 8x: facts to confirm, like a core team size that differs between the CEO’s June 2026 essay and LinkedIn, and fixes that aren’t design, like publishing pay for each role.\n\nNext time I would measure speed the way the site ships from the first day, because the local server sent files uncompressed and made pages look slower than they were. And I would set a word budget at the start. The last pass cut every page by 30 to 44 percent.',
      rows: [],
    },
  ],
  credit: 'Set in Inter Tight.',
}]
// A site in UNPUBLISHED (projects.ts) keeps its data and builds no page.
export const WEBSITES = ALL.filter((w) => !UNPUBLISHED.includes(w.slug))
