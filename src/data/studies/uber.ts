import type { Study } from '../studies'

// Uber and Uber Eats widgets. Stills and films come from the concept's own renders
// (aiProjects/uber/video/out); scripts/uber-media.sh copies and encodes them. Rerun it after a re-render.
const D = 'studies/uber'
const LIVE = 'https://uber-widgets.takramer.workers.dev'

export default {
  slug: 'uber-widgets',
  order: 2,
  name: 'Uber and Uber\u00a0Eats widgets',
  line: 'Home Screen widgets for the rides and orders you repeat',
  tag: 'Concept, 2026',
  count: '5 films, 9 stills',
  medium: 'Films and stills',
  facts: ['Product design, motion, front-end build', '2026', 'HTML, CSS, JavaScript, Cloudflare, Claude Code', 'Concept, not affiliated with Uber'],
  title: 'Uber and Uber Eats widgets: a concept | Thomas Kramer',
  description: 'A concept by Thomas Kramer: Uber and Uber Eats Home Screen widgets with the price on the button, in every size. Not affiliated with Uber.',
  // The 60-second top (Thomas, 4 December), from this page's own words; the lede keeps what it does not say.
  lede: 'Uber already shows a trip or a delivery in progress on the Lock Screen. Nothing covers the step before that, so I designed and coded an unofficial concept for it. It is a concept, not affiliated with Uber.',
  top: { problem: 'A lot of rides and food orders repeat, yet the full app still starts you from a blank screen.', call: 'Home Screen widgets for Uber and Uber Eats where the only button shows the live price.', tradeoff: 'A widget has no long press to lean on, so spending takes two taps: the first holds the price and charges nothing.', result: 'Every widget runs live in the browser on invented Charlotte data; every price is illustrative.' },
  // The card plays the page's lead film, the seamless widget wall (Thomas, 8 December), its middle cut to 3:2 at card
  // size; its loop starts at 1.5 s, on To work with Request $13.90 lifted, so the poster (its first frame) reads clearly.
  card: { pic: `${D}/films/wall-card.jpg`, video: '/clips/uber-wall-card.mp4' },
  links: [['Live site', LIVE]],
  live: LIVE,
  cover: `${D}/stills/flow.jpg`,
  preview: [
    { src: `${D}/stills/flow.jpg`, alt: 'Tap, confirm, done: three widget states, Request $13.90, then $13.90 held with 1:58 left and Not charged yet beside Confirm, then Booked $13.90 with On Lock Screen, and an iPhone Lock Screen showing Dre is 4 min away' },
    { src: `${D}/stills/overview.jpg`, alt: 'White Uber and Uber Eats widgets in a grid beside an iPhone Home Screen: To work with a black Request $13.90 button, Coffee with Reorder $11.85, Sunday 10 AM with Order $86.40 and Sun 4:20 PM with Reserve $34.60' },
    { src: `${D}/stills/commute.jpg`, alt: 'The commute widget in extra large, large, medium and small, each a To work card with UberX and Comfort choices and a black Request $13.90 button, beside an iPhone Home Screen' },
    { src: `${D}/films/week.jpg`, alt: 'Two square widgets on a Tuesday at 6:10 PM in rain: a black Uber card reading Home with Request $24.80 and Usually $16.20 struck through, and a white Uber Eats card reading Dinner with Reorder $27.40' },
    { src: `${D}/stills/modes.jpg`, alt: 'Four iPhones in a row showing the same three widgets in light, dark, tinted and clear modes, each with its Request $13.90 and Reorder $11.85 buttons still readable' },
    { src: `${D}/stills/presets.jpg`, alt: 'Five iPhone Home Screens side by side, each with a different widget set: Weekday, Household, Hungry, Away and One stack' },
  ],
  blocks: [
    {
      kind: 'films', id: 'ub-reel',
      // The wall runs the column's full width, cropped top and bottom (Part 11: a square film centred on a
      // grey mat cut its cards at both sides of the film and read as a load error).
      plates: [{ caption: 'One Tuesday, 7:38 AM: four widgets take their taps', bleed: true, shots: [{ src: `${D}/films/wall.jpg`, video: '/clips/uber-wall.mp4', film: true, alt: 'An 18 second silent loop of a wall of Uber and Uber Eats widgets in small, medium, large and extra large, all from the same Tuesday at 7:38 AM, stepping sideways. Four times one widget lifts to the centre and takes its taps: Comfort then Request and Confirm for the ride to work, Reorder and Confirm for the usual coffee, Book then Cancel for Maya’s ride, and one more bunch of bananas before Order and Confirm on the Sunday shop' }] }],
    },
    {
      kind: 'films', id: 'ub-idea', h: 'One sentence, one price, two taps', tab: 'Idea', plates: [{ caption: 'One tap holds the price, a second books it', shots: [{ src: `${D}/films/spend.jpg`, video: '/clips/uber-spend.mp4', film: true, alt: 'A 12 second silent film of one Uber widget on a white background: the button reads Request $13.90, a tap holds it as $13.90 held with a 2:00 countdown and Not charged yet, a second tap on Confirm turns it to Booked and a Live Activity then shows on a Lock Screen' }] }],
      p: 'Each widget is one finished sentence: where or what, when, how much. The only button carries the live price, like Request $13.90 or Reorder $11.85. A widget has no long press to lean on, so spending takes two taps. The first holds the price for two minutes and charges nothing. The second books it.\n\nThen the widget goes quiet and Uber’s own Live Activity takes over. The concept stops where Uber’s product starts.',
    },
    {
      kind: 'films', id: 'ub-today', h: 'What Uber ships today', tab: 'Research', plates: [],
      p: 'Uber’s ride widget (November 2024) holds saved places and a search, and the Eats widget (October 2023) a search bar, top spots and recent orders, according to MacRumors and 9to5Mac. As far as I could find, neither shows a price, an arrival time or a one‑tap reorder.\n\nThat gap is the concept. Robinhood was reading at a glance; this is acting at a glance, so no map, no photos and no gradients. A circle, a line, a square and a price.',
    },
    {
      kind: 'films', id: 'ub-week', h: 'The same squares, all week', tab: 'In use', pair: true, plates: [
        { caption: 'Same two squares at 6:10 PM on a rainy Tuesday', shots: [{ src: `${D}/films/week.jpg`, video: '/clips/uber-week.mp4', film: true, alt: 'A 12 second silent film of two square widgets as the day and the clock change: Commute and The usual swap their sentence and price, and at 6:10 PM on Tuesday in rain the Uber card turns black and shows Request $24.80 with the usual $16.20 struck through beside an Uber Eats Dinner card at $27.40' }] },
        { caption: 'The Sunday shop and the airport ride, before you need them', shots: [{ src: `${D}/films/plans.jpg`, video: '/clips/uber-plans.mp4', film: true, alt: 'A 12 second silent film of two plan widgets: the Sunday 10 AM grocery basket from Elizabeth Market first shows Skip week and Undo skip, then swaps an out-of-stock item and its Order button drops by $1.20 to $85.20, then a Trips ahead card shows a delayed flight and moves the 6:15 AM ride to CLT later in one tap' }] },
      ],
      p: 'Commute and The usual follow the clock, not a trip. Coffee at 7:40, a bowl at 11:45, Lotus\u00a0Noodle\u00a0House on Tuesdays. In a surge the Uber card turns black and shows the fare it usually is, so the price change is not a surprise.\n\nRestock holds the Sunday basket, 18 items for $86.40, and locks Saturday at 8 PM. Skip it or swap an item before then. Trips\u00a0ahead holds the rides you booked and the ones you book around a flight: the 6:15 AM ride to CLT, and Reserve $34.60 for the ride home from CLT after you land.\n\nIf the flight slips, the pickup moves with it, at no charge.',
    },
    {
      kind: 'films', id: 'ub-modes', h: 'Light, dark, tinted, clear', tab: 'Modes', plates: [
        { caption: 'Light, dark, tinted, clear, Lock Screen and StandBy', shots: [{ src: `${D}/films/modes.jpg`, video: '/clips/uber-modes.mp4', film: true, alt: 'A 12 second silent film of the same widgets on an iPhone Home Screen in light, dark, tinted and clear, then the Lock Screen widgets, ending on StandBy at night in red with a 6:15 ride to CLT and a 7:40 ride to work' }] },
      ],
      p: 'Every widget is built for light, dark, tinted and clear, plus StandBy. Tinted is one blue ink on navy; clear is white type on dimmed glass. Eats green marks the word Eats and savings, never meaning on its own, and the green text reaches 4.7:1 on white.\n\nI work at 400% zoom, so contrast is my own daily test, not a checklist.',
    },
    {
      kind: 'deck', id: 'ub-sets', h: 'Every widget, every size', tab: 'Widgets', title: 'Widget stills',
      p: 'Commute, The usual, Restock, Trips\u00a0ahead, then wallet, family, favorites and team lunch. Each shows small to extra large beside a Home Screen.',
      slides: [
        { src: `${D}/stills/overview.jpg`, label: 'The usual, on the Home Screen', alt: 'The usual, on the Home Screen: a grid of widgets, among them To work with Request $13.90, Coffee with Reorder $11.85, Sunday 10 AM with Order $86.40, Sun 4:20 PM with Reserve $34.60 and a $184.60 saved wallet, beside an iPhone showing three of them' },
        { src: `${D}/stills/commute.jpg`, label: 'The commute', alt: 'The commute: To work in extra large, large, medium and small. The extra large adds This week, 2 of 10 rides for $30.10, tonight home at $16.20, tomorrow at $13.90 and a fare range of $12.60 to $15.20 with $13.90 today' },
        { src: `${D}/stills/usual.jpg`, label: 'The usual order', alt: 'The usual order: a Coffee widget from Ember Coffee Co., oat latte and croissant with $0 delivery and Reorder $11.85, in large, medium and small, the large listing Greenline Bowls at $14.20 and Lotus Noodle House at $27.40' },
        { src: `${D}/stills/restock.jpg`, label: 'The weekly shop', alt: 'The weekly shop: Sunday 10 AM, 18 items from Elizabeth Market locking Sat 8 PM, an extra large list with plus and minus steppers for oat milk, eggs, bananas and Greek yogurt, Skip week and Order $86.40' },
        { src: `${D}/stills/trips.jpg`, label: 'Trips ahead', alt: 'Trips ahead: a 6:15 AM ride to CLT tomorrow with $31.80 locked, a list of rides on Dec 6, 8 and 18, and a Return Sun 4:20 PM with a black Reserve $34.60 button' },
        { src: `${D}/stills/more.jpg`, label: 'Wallet, family, favorites, team lunch', alt: 'Four more widgets: a wallet showing $184.60 saved with Uber Cash $23.40, a family ride for Maya at 3:50 PM with Book Thu $9.40, favorite Eats places with their hours, and a team lunch reading 7 of 9 in with Place $103.40' },
      ],
    },
    {
      kind: 'deck', id: 'ub-system', h: 'Modes, presets and the flow', tab: 'System', title: 'System stills',
      p: 'The same widgets in each mode, five Home Screens built from them, and the two‑tap flow on a Lock Screen.',
      slides: [
        { src: `${D}/stills/modes.jpg`, label: 'The same widgets in four modes', alt: 'Still Uber in any light: four iPhones labelled Light, Dark, Tinted and Clear, each with the same To work, Coffee and $184.60 savings widgets and a readable black, white, light blue or frosted button' },
        { src: `${D}/stills/presets.jpg`, label: 'A Home Screen for each kind of day', alt: 'A Home Screen for each kind of day: five iPhones labelled Weekday, Household, Hungry, Away and One stack, each with a different widget set from Commute and The usual to a large Trips ahead' },
        { src: `${D}/stills/flow.jpg`, label: 'Tap, confirm, done', alt: 'Tap, confirm, done: three widget states, Request $13.90, then $13.90 held with 1:58 left and Not charged yet beside Confirm, then Booked $13.90 with On Lock Screen, and an iPhone Lock Screen showing Dre is 4 min away' },
      ],
    },
  ],
} satisfies Study
