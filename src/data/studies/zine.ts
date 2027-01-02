import type { Study, ZineFace, ZineLeaf, ZineSpread } from '../studies'

// The faces come from scripts/zine-cut.mjs: the 200 dpi renders cut on their crop marks. A page is
// 396 pt wide; the fold-out leaf is 387 (pages 7 and 10) with a 378 pt flap (pages 8 and 9).
const face = (file: string, label: string, alt: string, w: ZineFace['w'] = 396): ZineFace => ({ src: `studies/zine/pages/${file}.jpg`, label, alt, w })
const BLUE = 'A solid blue page'

const F = {
  cover: face('cover', 'Front cover', 'Zine cover in blue on white: the word ubiquitous repeated in rows to fill a giant letter G around the title Paula Scher Designs the World'),
  ifc: face('ifc', 'Inside front cover', BLUE),
  title: face('title', 'Title page', 'The title page: Ubiquitous, Paula Scher Designs the World'),
  p02: face('02', 'Page 2', 'Page 2: a pull quote from Scher above Introducing: Paula Scher, in two columns'),
  p03: face('03', 'Page 3', 'Page 3: a black and white portrait of Paula Scher'),
  p04: face('04', 'Page 4', 'Page 4: Inspiring the Inspiration, under Herbert Matter’s Swiss tourism poster'),
  p05: face('05', 'Page 5', 'Page 5: Scher’s Swatch poster, which borrows from Matter’s, over the Picasso line Good artists borrow, great artists steal'),
  p06: face('06', 'Page 6', 'Page 6: $1.5 Million in 5 Minutes, the Citi logo sketched on a napkin beside the finished logo'),
  p07: face('07', 'Page 7', 'Page 7: a Citibank branch above a row of Citi ATMs', 387),
  p08: face('08', 'Page 8', 'Page 8: Bringing the Funky, under the logo Scher drew for The Public\u00a0Theater', 378),
  p09: face('09', 'Page 9', 'Page 9: a Public\u00a0Theater poster, play titles stacked edge to edge in black, red and blue', 378),
  p10: face('10', 'Page 10', 'Page 10: Scher’s poster for Bring in ’da Noise, Bring in ’da Funk, a dancer mid-leap among stacked type', 387),
  p11: face('11', 'Page 11', 'Page 11: a yellow Public\u00a0Theater season poster, a dancer among stacked play titles'),
  p12: face('12', 'Page 12', 'Page 12: Box It Up!, MoMA’s identity on a banner down the side of the building'),
  p13: face('13', 'Page 13', 'Page 13: MoMA ads in a subway station and printed pieces on the same grid'),
  p14: face('14', 'Page 14', 'Page 14: Where’d the Window Go?, the Windows\u00a08 logo against the Windows 7 flag'),
  p15: face('15', 'Page 15', 'Page 15: a subway car wrapped for Windows\u00a08 and a gallery wall of its colored posters'),
  p16: face('16', 'Page 16', 'Page 16: Scher’s logos for the Holocaust Memorial Museum, the Metropolitan Opera, New York City Ballet, the High Line, Heart and Stroke and Jazz at Lincoln Center'),
  p17: face('17', 'Page 17', 'Page 17: Paula Scher Is Influential Across The Globe And Generations Of Designers, between the Tiffany, New York Philharmonic and Shake Shack logos'),
  p18: face('18', 'Page 18', 'Page 18: the works cited'),
  ibc: face('ibc', 'Inside back cover', BLUE),
  back: face('back', 'Back cover', 'Zine back cover: the word ubiquitous repeated in blue rows, set on its side'),
}

// Ten leaves, front then back. The fifth folds out: its flap lies against page 10 until it is opened.
const leaves: ZineLeaf[] = [
  { front: F.cover, back: F.ifc },
  { front: F.title, back: F.p02 },
  { front: F.p03, back: F.p04 },
  { front: F.p05, back: F.p06 },
  { front: F.p07, back: F.p10, flap: { front: F.p08, back: F.p09 } },
  { front: F.p11, back: F.p12 },
  { front: F.p13, back: F.p14 },
  { front: F.p15, back: F.p16 },
  { front: F.p17, back: F.p18 },
  { front: F.ibc, back: F.back },
]

// The flat sheets, one per PDF page: what a reader without script sees. Alts are the set's in one-offs.json.
const S: [label: string, alt: string][] = [
  ['Front cover', F.cover.alt],
  ['Inside front cover and title page', 'Zine opening spread: a blue left page and the title page, Ubiquitous, Paula Scher Designs the World'],
  ['Pages 2 and 3', 'Zine pages 2 and 3: a pull quote and Introducing: Paula Scher, beside a black and white portrait of her'],
  ['Pages 4 and 5', 'Zine pages 4 and 5: Inspiring the Inspiration, setting Herbert Matter’s Swiss tourism poster beside Scher’s Swatch poster'],
  ['Pages 6 to 8', 'Zine pages 6 to 8, a gatefold: the Citi logo sketched on a napkin, a Citibank branch, and Bringing the Funky on The Public\u00a0Theater'],
  ['Pages 9 to 11', 'Zine pages 9 to 11, a gatefold: three of Scher’s Public\u00a0Theater posters, typography stacked edge to edge'],
  ['Pages 12 and 13', 'Zine pages 12 and 13: Box It Up!, MoMA’s identity on a building banner, subway ads and printed pieces'],
  ['Pages 14 and 15', 'Zine pages 14 and 15: Where’d the Window Go?, the Windows\u00a08 logo against Windows 7, with a subway car and a gallery wall'],
  ['Pages 16 and 17', 'Zine pages 16 and 17: a wall of Scher’s logos, from New York City Ballet to Shake Shack, and her influence on other designers'],
  ['Page 18 and inside back cover', 'Zine page 18: the works cited, beside a blue page'],
  ['Back cover', F.back.alt],
]
const spreads: ZineSpread[] = S.map(([label, alt], i) => ({ src: `studies/zine/spreads/${String(i + 1).padStart(2, '0')}.jpg`, label, alt }))
const at = (n: number) => ({ src: spreads[n - 1].src, alt: spreads[n - 1].alt })

export default {
  slug: 'paula-scher-zine',
  order: 3,
  name: 'Paula\u00a0Scher Zine',
  line: 'Her career in a zine with a fold-out',
  tag: 'School, 2024',
  count: '18 pages, one fold-out',
  medium: 'Editorial design',
  facts: ['Writing, editorial\u00a0design', '2024', 'InDesign', 'Class project, UNC\u00a0Charlotte'],
  title: 'Paula Scher zine: Ubiquitous | Thomas Kramer',
  description: 'Ubiquitous, a zine on Paula Scher that Thomas Kramer wrote and designed in 2024. Turn the pages and open the fold-out in the browser.',
  lede: 'Ubiquitous: Paula Scher Designs the World is a zine I wrote and designed at UNC\u00a0Charlotte in spring\u00a02024. It follows Scher from the Citi logo she drew on a napkin to The Public\u00a0Theater, MoMA and Windows\u00a08. One leaf folds out to three of her Public\u00a0Theater posters side by side. Turn the pages, then open the\u00a0fold.',
  cover: 'studies/zine/spreads/06.jpg',
  preview: [at(6), at(3), at(7), at(5), at(4), at(8)],
  blocks: [{ kind: 'zine', id: 'zine', title: 'Ubiquitous, the zine', leaves, spreads }],
} satisfies Study
