import { UNPUBLISHED, type Plate, type Tab, type Top } from './projects'

export interface DeckSlide { src: string; label: string; alt: string }          // src under src/assets
export interface ZineFace { src: string; alt: string; label: string; w: 396 | 387 | 378 }  // w: trim width in pt
export interface ZineLeaf { front: ZineFace; back: ZineFace; flap?: { front: ZineFace; back: ZineFace } }
export interface ZineSpread { src: string; alt: string; label: string }          // flat fallback, one per PDF page

interface B { id: string; h?: string; tab?: Tab; p?: string }                   // id: heading id and hash prefix; tab: a block with a heading needs one (Contents)
export type Block =
  | (B & { kind: 'films'; plates: Plate[]; pair?: boolean })                     // each shot: src poster, video, film: true
  | (B & { kind: 'deck'; title: string; slides: DeckSlide[] })
  | (B & { kind: 'zine'; title: string; leaves: ZineLeaf[]; spreads: ZineSpread[] })
  | (B & { kind: 'live'; hub: string; demos: { name: string; href: string; src: string; alt: string }[] })

export interface Study {
  slug: string
  order: number            // 1 first; home shows the first three
  name: string
  line: string             // one line under the name in a row
  tag: string              // 'Concept, 2026'
  count: string            // '11 slides': the set's tile on One-offs only
  medium: string           // 'Films and stills': what the rows and Home show; never how many (Thomas, 21 November)
  facts: [role: string, year: string, made: string, client: string]
  // A flagship study's card on Home's cover (staff teardown, 3 December): a name short enough for a
  // small card's one line, and the two halves of its caption, what it is and who it is for. pic: the
  // cover's picture, a 3:2 crop of the real screens (Part 11, 6 December); cover stays the share card.
  home?: { name: string; hero: [what: string, who: string]; pic?: string }
  // The film its card plays on Home and /work (Part 17, Thomas: "Robinhood and uber concepts should be video
  // thumbnails"): the study's lead film cut to the card's 3:2 at 1200 x 800, and pic, its first frame.
  card?: { pic: string; video: string }
  title: string            // under 60 characters
  description: string      // under 155
  lede: string             // the one paragraph
  top?: Top                // a flagship's 60-second top, under the facts (staff teardown, 3 December)
  links?: [text: string, href: string][]   // first is the button
  live?: string            // URL of a live site: the row shows the Live marker
  cover: string            // 16:9 asset: share card
  preview: { src: string; alt: string }[]  // exactly six 16:9-friendly images; home shows three
  blocks: Block[]
}

// One file per study in ./studies/, default export a Study. A new study is a new file. A study in
// UNPUBLISHED (projects.ts) keeps its file and builds no page.
const files = import.meta.glob<{ default: Study }>('./studies/*.ts', { eager: true })
export const STUDIES = Object.values(files).map((m) => m.default).filter((s) => !UNPUBLISHED.includes(s.slug)).sort((a, b) => a.order - b.order)
export const STUDY = Object.fromEntries(STUDIES.map((s) => [s.slug, s]))
