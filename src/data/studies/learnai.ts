import type { Study } from '../studies'

// LearnAI, a self-initiated concept: designed in Figma, built as a live panel. Stills are the live site at
// 1440 x 810 and 390 x 844 (12 December, after the nav took Thomas's own mark), the Figma 1920 frame beside
// the live page at 1920, and the series card component sheets. The film is the live site, recorded frame
// by frame at 2x with its animations slowed and retimed to true speed.
const D = 'studies/learnai'
const LIVE = 'https://learnai.takramer.workers.dev'

export default {
  slug: 'learnai',
  order: 5,
  name: 'LearnAI',
  line: 'A panel for learning AI tools by building real projects',
  tag: 'Concept, 2026',
  count: '1 film, 14 stills',
  medium: 'Film and stills',
  facts: ['Product design, front-end build', '2026', 'Figma, HTML, CSS, JavaScript, Cloudflare, Claude Code', 'Self-initiated concept'],
  // The card plays the lead film cut to 3:2 at card size, the panel centred.
  card: { pic: `${D}/films/panels-card.jpg`, video: '/clips/learnai-panels-card.mp4' },
  title: 'LearnAI: a learning panel concept | Thomas Kramer',
  description: 'A concept by Thomas Kramer: LearnAI, one floating panel for learning AI and cloud tools by building real projects. Designed in Figma, built live.',
  lede: 'LearnAI is my concept for learning AI and cloud tools by building something real with them.\n\nI designed it in Figma, then built it as a working panel you can open in the browser and click through.',
  top: {
    problem: 'A course that opens on a lecture puts the thing you came to build several screens away.',
    call: 'One floating panel with three modes, Build, Learn and Library, where the first screen is a thing to make.',
    tradeoff: 'No backend yet: Generate sends nothing and says so, instead of faking a project.',
    result: 'Every mode, filter, bookmark and check-off works live in the browser, on a desktop and on a phone.',
  },
  // The live build is the button; the Figma prototype follows as the page's second link (the rule style).
  links: [['Live site', LIVE], ['Figma prototype', 'https://www.figma.com/proto/HetS2lzjDPbYvSkECTLkgL/AI_Learner_Platform_UX?node-id=1-4&viewport=621%2C1714%2C0.19&t=VsVXoG4uw0y4JwSG-1&scaling=min-zoom&content-scaling=fixed&page-id=0%3A1']],
  live: LIVE,
  cover: `${D}/stills/learn.jpg`,
  preview: [
    { src: `${D}/stills/learn.jpg`, alt: 'The LearnAI panel on Learn: All, Guided Paths, Tools and Concepts filters over Latest Series cards for Ollama, Three-Tier and Obsidian, each with a project count on its tab, a bookmark and a band of orange or blue' },
    { src: `${D}/stills/detail.jpg`, alt: '' },
    { src: `${D}/stills/community.jpg`, alt: '' },
    { src: `${D}/stills/library.jpg`, alt: '' },
    { src: `${D}/stills/phones.jpg`, alt: '' },
    { src: `${D}/stills/figma-build.jpg`, alt: '' },
  ],
  blocks: [
    {
      kind: 'films', id: 'lai-reel',
      plates: [{ caption: 'Build, Learn and Library in one panel', shots: [{ src: `${D}/films/panels.jpg`, video: '/clips/learnai-panels.mp4', film: true, alt: 'A 14 second silent film of the LearnAI panel at desktop width: Build opens on I want to build with Launchpad ideas, then Community shows top-rated learner prompts; Learn shows colour-coded series cards, the Three-Tier card lifts its blue band on hover and the Tools filter changes the grid; Ollama opens and its second project is checked off; Library shows saved and completed series; then back to Build' }] }],
    },
    {
      kind: 'films', id: 'lai-idea', h: 'Start with the thing you want to make', tab: 'Idea', plates: [],
      p: 'Build opens on one field, I want to build, with two sets of starting points under it: Launchpad ideas grouped by tool, like Claude, Cursor and Ollama, and the top-rated prompts other learners wrote. Learn holds the guided series. Library holds what you saved and what you finished.\n\nAll three share one floating panel, 714 px wide on a desktop. Switching modes changes the card’s height in one 280 ms motion and fades the new view in. Filters switch at once, since you press them often.',
    },
    {
      kind: 'deck', id: 'lai-modes', h: 'Three modes, one panel', tab: 'In use', title: 'LearnAI screens',
      p: 'Each series card carries one of five colours: orange, blue, yellow, green or purple. The colour is a fill that marks the series, never text, so titles stay dark on a light card. A bookmark saves a series to Library. Open one and its projects list in order, each with a circle to check off, and the tab counts what is left.',
      slides: [
        { src: `${D}/stills/build.jpg`, label: 'Build: Launchpad', alt: 'The LearnAI panel at desktop width over a paper page with LEARN BY DOING set large behind it: Build selected, a field reading I want to build with a Generate button, and Launchpad ideas for Claude, Cursor and Ollama such as Build a Claude app with tool use and Create a portfolio website' },
        { src: `${D}/stills/community.jpg`, label: 'Build: Community prompts', alt: 'Build on Community: Top rated Learner created prompts, among them Create a SaaS website using Cursor specializing in primary education, Create a GUI to manage an Agent Team and Get started with AWS for enterprise security' },
        { src: `${D}/stills/learn.jpg`, label: 'Learn: every series', alt: 'Learn selected: All, Guided Paths, Tools and Concepts filters over Latest Series cards for Ollama, Three-Tier and Obsidian, each with a project count on its tab, a bookmark and a band of orange or blue' },
        { src: `${D}/stills/detail.jpg`, label: 'A series and its projects', alt: 'The Ollama series open under a Back link: an orange band, 1 Project left to complete on its tab, a bookmark and a link button, a short description, then Run Ollama On Your Own Machine checked and Build a RAG API with FastAPI still open, each with 50+ completions' },
        { src: `${D}/stills/library.jpg`, label: 'Library: saved and finished', alt: 'Library selected: All, Official, Community and Generated by Me filters, Saved Series for Midjourney, Ollama and Compute, and Completed Series for Cursor, MCP Servers and Claude, each marked with a check' },
        { src: `${D}/stills/phones.jpg`, label: 'On a phone', alt: 'Four phone screens at 390 px wide: Build, Learn, the Ollama series and Library, each a sheet under LEARN BY DOING with a tab bar for Ask, Projects and Documentation at the bottom' },
      ],
    },
    {
      // The variables and components from the Figma Showcase page (figma/showcase, 12 December), cut to 16:9, then
      // the series card sheets. The Type rows stay out: their display sample is set from the share cards, not the product.
      kind: 'deck', id: 'lai-system', h: 'One set of variables under every part', tab: 'System', title: 'Variables and components in Figma',
      p: 'Under the Figma components sits one variable collection of 19 tokens: 11 colours, three radii of 10, 20 and 30 px, and five spacing steps from 4 to 20 px. Across 15 component sets, 46 fills, 44 gradient stops, 371 radii and 564 gaps and paddings point at those tokens, so changing one changes every part that uses it. Also, 10 of the 11 colour styles now point at the variables, and I renamed 60 variants to plain names like state=hover.\n\nThe series card is one component in five colours, at rest and on hover, with a second set for finished series that swaps the bookmark for a check. On hover the colour band rises up the\u00a0card.',
      slides: [
        { src: `${D}/stills/sys-colour.jpg`, label: 'Colour variables', alt: 'Eleven colour swatches from the Figma variables, each named with its hex value: leather #2D221D, hold #E5DBD7, paper #EBE7DF, white and wordmark #D6CDC9, then the series colours orange #FF7B2A, blue #1E88F7, yellow #FFDB18, green #0CE4B8, purple #8C3ED9 and glow #FFEDCF' },
        { src: `${D}/stills/sys-radius.jpg`, label: 'Radius and spacing', alt: 'Radius variables sm, md and lg at 10, 20 and 30 px, bound on 371 corners, beside spacing variables xs to xl at 4, 8, 10, 16 and 20 px, bound on 564 gaps and paddings' },
        { src: `${D}/stills/sys-select.jpg`, label: 'Button and panel selector', alt: 'The button component, Generate at default and on hover in dark brown, above the mainSelect component: Build, Learn and Library tabs at default and on hover, each variant labelled like tab=build, state=hover' },
        { src: `${D}/stills/sys-parts.jpg`, label: 'Small parts', alt: 'Six small components with every variant labelled: promptCard at default, hover and pressed, switcher and back at default and hover, hoverUnderline with Claude underlined on hover, bookmark unsaved and saved, and complete as an empty circle and a check' },
        { src: `${D}/stills/sys-project.jpg`, label: 'Project row', alt: 'The projectSelector component at default and on hover: Run Ollama On Your Own Machine, Also in: RAG API (Lesson 1), three avatars and 50+ completions, with a chevron at the right' },
        { src: `${D}/stills/cards-save.jpg`, label: 'Series card, with bookmark', alt: 'A Figma component sheet of ten series cards titled Prompt Engineering, 8 Projects on each tab: purple, orange, yellow, green and blue at rest with a thin band of colour, then the same five on hover with the colour filling the top' },
        { src: `${D}/stills/cards-done.jpg`, label: 'Series card, finished', alt: 'The same ten Prompt Engineering cards in five colours at rest and on hover, each with a dark check where the bookmark was' },
      ],
    },
    {
      kind: 'films', id: 'lai-build', h: 'From Figma to a working build', tab: 'Build',
      plates: [{ caption: 'The Ollama series in Figma, left, and live at 1920 px, right', shots: [{ src: `${D}/stills/figma-build.jpg`, alt: 'The Ollama series view twice, side by side: on the left the Figma frame, where both projects read Run Ollama On Your Own Machine; on the right the live build, where the second reads Build a RAG API with FastAPI' }] }],
      p: 'I built it in plain HTML, CSS and one JavaScript file on Cloudflare, with no framework. Every state lives in the address, so a filter or a series can be linked and the browser’s Back button works. Saved and finished series stay in the browser.\n\nWhere the build differs from Figma, it is on purpose. The Figma placeholder sat in full ink, so an empty field looked filled; the build mutes it. The file listed the same project twice under Ollama, so the second became Build a RAG API with FastAPI. The Figma fonts were trial cuts with no web licence, so the build uses Hanken Grotesk and Source Serif 4.\n\nUnder 600 px the panel becomes a bottom sheet. The series grid follows the panel’s width, not the window’s: three columns, then two, then one, because two columns at 390 px broke Cybersecurity mid-word.',
    },
  ],
} satisfies Study
