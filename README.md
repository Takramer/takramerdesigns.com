# takramerdesigns.com

The source of [takramerdesigns.com](https://www.takramerdesigns.com), the portfolio of Thomas Kramer, a brand and product designer who builds what he designs.

![The takramerdesigns.com home page at 1440 px wide](docs/readme-hero.jpg)

The code is public to read. The work it shows is not licensed for reuse; see [Rights](#rights).

## What this repo is

A public copy of a private working repo. Each time Thomas publishes, a script replaces this repo with one commit that holds the site's current files. There is no history here, so a file he removes there is gone from here too. Pull requests can't land, because the next publish overwrites them.

## How it is built

- [Astro](https://astro.build), static pages only. One plain script, `public/site.js`, runs the motion and interaction. No client framework ships to readers.
- Hosted on Cloudflare Pages. One Pages Function, `functions/api/wx.js`, reads Charlotte's current weather from the National Weather Service for the footer. It reads nothing from the visitor and sets no cookie.
- [Umami](https://umami.is) counts visits and clicks without cookies.
- `src/middleware.ts` runs every page through one text pass that keeps hyphenated words and number-unit pairs on one line, without adding invisible characters.
- Type: the Geist family (SIL Open Font License) and [Endless](https://www.behance.net/gallery/247864363/ENDLESS-Geometric-Sans-Serif-Free-Font) for titles.

## Worth reading

- `src/lib/marks.ts` reads every logo's SVG at build time and finds its anchor points, the squares a designer sees at 400% zoom.
- `src/components/Draw.astro` draws a mark the way it was made: anchor points, then bezier handles, then the outline, then the fill.
- `src/pages/logos.astro` and the lens in `public/site.js` zoom any mark to 400% with its anchor points showing.
- `src/pages/llms.txt.ts` and `src/pages/sitemap.xml.ts` build the files search and answer engines read.

## Run it

```bash
npm install
npm run dev      # http://127.0.0.1:8796
npm run build    # static site in dist/
```

The Endless font file is not in this copy, because its terms allow use but say nothing about handing the file out. Without it, titles fall back to Geist; everything else works.

## Rights

The code is here to read. The work it shows (the marks, images, case studies and writing) belongs to Thomas Kramer and his clients, and none of it is licensed for reuse.
