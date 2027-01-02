import type { Study, DeckSlide } from '../studies'

// The slides from Thomas's PDF (April 2026), rendered at 1920 by 1080. Labels are the slide titles;
// alts are the Megapack set's in one-offs.json (files 07, 32, 21, 41, 44, 56, 46, 57, 48, 51, 53).
const S: [label: string, alt: string][] = [
  ['Cover', 'Tesla Megapack sales deck cover: rows of battery units across green hills'],
  ['Future Looking', 'Tesla Megapack slide titled Future Looking beside a desert battery site'],
  ['Versus the Peaker Plant', 'Tesla Megapack slide comparing battery storage with a smoking peaker plant, with cost and emissions figures'],
  ['By the Numbers', 'Megapack sales deck slide with uptime, capacity, deployment and warranty figures beside rows of white battery units'],
  ['The Business Case', 'Megapack sales deck slide on the business case for capacity, with savings and incentive figures'],
  ['Service', 'Megapack sales deck slide titled Service, with text on Tesla servicing beside a technician at a laptop between rows of white battery units'],
  ['Better for All', 'Megapack sales deck slide on benefits to the grid, communities and businesses, beside an aerial photo of a neighborhood'],
  ['For You', 'Megapack sales deck slide titled For You, with four customer types set under aerial photos of battery sites and a factory'],
  ['Deployment Roadmap', 'Megapack sales deck slide with a five-step deployment roadmap beside a construction site photo'],
  ['Choose Megapack', 'Megapack sales deck slide on why to choose Megapack, over a blue-tinted aerial photo of battery rows'],
  ['Buy Today, Power Tomorrow', 'Closing Megapack sales deck slide: a black and white tunnel of light with the line Buy today, Power tomorrow'],
]
const slides: DeckSlide[] = S.map(([label, alt], i) => ({ src: `studies/megapack/s-${String(i + 1).padStart(2, '0')}.jpg`, label, alt }))
const at = (n: number) => ({ src: slides[n - 1].src, alt: slides[n - 1].alt })

export default {
  slug: 'megapack-sales-deck',
  order: 4,
  name: 'Megapack Sales\u00a0Deck',
  line: 'A pitch against the peaker plant',
  tag: 'Concept, 2026',
  count: '11 slides',
  medium: 'Sales deck',
  // CONFIRM: the PDF is an Acrobat export; the slide PNGs beside it carry Software: Figma.
  facts: ['Presentation\u00a0design', '2026', 'Figma', 'Concept, not\u00a0affiliated with\u00a0Tesla'],
  title: 'Megapack sales deck: a Tesla concept | Thomas Kramer',
  description: 'A sales deck for Tesla Megapack by Thomas Kramer: the case against the peaker plant, the figures, service and deployment. A concept.',
  // The 60-second top (Thomas, 4 December), from this page's own words. A concept has no trade-off of its
  // own on the page, so that line says what it is; the result is the deck itself, no figure.
  lede: 'A sales deck Tesla could hand a utility buyer. I made it as a concept, with no tie to\u00a0Tesla.',
  top: { problem: 'A utility buyer weighing battery storage against a gas peaker plant.', call: 'Set Megapack against the peaker plant first, every photo cut into tall panels, the rhythm of a row of battery units.', result: 'A concept, with no tie to Tesla: one deck from the peaker plant through the figures, the business case, service and a five-step deployment.' },
  cover: slides[0].src,
  card: { pic: 'studies/megapack/card.jpg' }, // the cover slide cut to the card's shape from its left edge, so MEGAPACK stays whole
  preview: [at(1), at(3), at(11), at(4), at(7), at(9)],
  blocks: [{ kind: 'deck', id: 'slide', title: 'Megapack sales deck', slides }],
} satisfies Study
