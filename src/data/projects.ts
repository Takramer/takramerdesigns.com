// The projects, in the live site's order (07 decision 8). Slugs are the live URLs. A page's number on
// its crumb comes from num() below, not from here.
// Copy: synthesis/10-copy-v3.md, sections 1.1 to 2.5 and 5. Images: src/assets.

export type Tag = 'brand' | 'product' | 'engineering'
// video: a short muted clip in public/ that plays over the still while in view (round 4). Only for
// what a still can't show, such as a component that moves. film: the clip waits on its poster (the
// film's first frame) until pressed, as for the P3 case films of real use (6 November).
export interface Shot { src: string; alt: string; label?: string; video?: string; film?: boolean; ctl?: 'start' } // ctl: the film's Pause takes the bottom-left corner, where the recorded site has its own control at the right
// A sheet lays its crops out at one scale, each as wide as its source in CSS px (the -2x or -3x at the
// end of the file name), on a 1px ink rule: a component sheet, not a row of screens (N21).
// at: the story section a plate shows, an index into story (Option B, 22 November: set on every
// plate of a case with a story). The first plate leads the page, whatever its section.
// lead: this plate leads the page in place of the first, where the first repeats the hero's screen.
export interface Plate { caption: string; shots: Shot[]; sheet?: boolean; at?: number; lead?: boolean; bleed?: boolean } // bleed: a study film that runs the column's full width, cropped top and bottom
// The 60-second top (staff teardown, 3 December): four lines under the facts, built only from words
// already on the page. A case with a top drops Overview, and its Contents capsule follows the top (after
// the demo, 3 December: every case and study has one again); a study shares it.
export interface Top { problem: string; call: string; tradeoff: string; result: string }
export const TOP: [key: keyof Top, label: string][] = [['problem', 'Problem'], ['call', 'The call'], ['tradeoff', 'Trade-off'], ['result', 'Result']]
// The Contents capsule's labels (Thomas, after the demo, 3 December: "consistent reusable 1-2 word headings
// for use across all projects"). One word or two for each kind of section, the same on every case and
// study; a section's heading on the page keeps its own words. The first line names a story section, the
// second a part every case builds the same way (case and study pages); the third, About's four parts
// (4 December).
export type Tab = 'Idea' | 'Research' | 'Process' | 'System' | 'Build' | 'Testing' | 'Launch' | 'People' | 'Photography' | 'Handoff' | 'Brand' | 'Campaign' | 'Social' | 'Website' | 'In use' | 'Modes' | 'Live Activities' | 'Widgets'
  | 'Overview' | 'Results' | 'Work' | 'Mark build' | 'Pitch deck' | 'Prototype' | 'Prototypes' | 'Looking back'
  | 'Sight' | 'Principles' | 'Experience' | 'Build log'
export interface Project {
  slug: string
  name: string
  line: string // the index's four-word outcome
  hero?: [what: string, who: string] // home's cover caption, two lines: what the work is, who it is for (17 November)
  claim: string // one claim everywhere: cover, home section, case page
  result?: string // home's More projects row: the project's goal, from its brief (Thomas, 7 November)
  thumb: string
  // A card's picture where the thumb is a device on a photo (Part 12, 6 December: one card everywhere,
  // flat screens or flat artwork on the mat). The thumb stays the case page's hero.
  cover?: string
  alt: string
  tags: Tag[]
  facts: [role: string, year: string, made: string, client: string]
  with?: string // who the work was made with, a With row after the facts (Part 14, Thomas: "for grace one at least you can talk about stakeholders")
  title: string // under 60 characters
  description: string // under 155
  lede: string
  // Round 7 (a product designer's note, 5 November): why the work was needed, and what it changed.
  // Sources: the old site's Problem and Outcome paragraphs (research/02a), the vault's Nydex and
  // Underline pages, and this file's stories. No new figures.
  problem: string
  impact: string
  top?: Top
  credit?: string
  // Links under the facts (6 November): the live site, the full deck. Prototypes add their own.
  links?: [text: string, href: string][]
  // A figure can open its proof (I4, 4 November): the pages, the components or the test names.
  figures?: [value: string, caption: string, proof?: 'pages' | 'components'][]
  outcomes?: string[]
  gallery?: Plate[]
  // A paragraph that starts with '> ' is a quote. li: a list after the paragraphs (a short head before
  // ': ' sets in bold); table: rows after that, the first row its header (copy v4, 24 November); link:
  // one rule link last (staff teardown: Nydex's test names moved to a plain file).
  // tab: the section's label in the Contents capsule (Tab, below); the heading on the page keeps its words.
  story?: { h: string; tab: Tab; p: string[]; li?: string[]; table?: string[][]; link?: [text: string, href: string] }[]
  // The case's close, after the work (R1, 15 November: Nydex ended on figures with no learnings).
  learned?: string[]
  learnedH?: string // the close's heading; 'What stayed with me' unless set
  // Figma prototypes, from the old site's CMS (_extract/cms-backup-2026-10-29.json). Each file is
  // shared "anyone with the link"; the case page loads one only when the reader asks.
  prototypes?: [label: string, url: string][]
}

// Off the site (staff teardown, 3 December): no page, card, link, sitemap entry or list entry, and each
// address sends a 301 to /work (public/_redirects). Data and assets stay. To bring one back, delete its
// slug here and its line in public/_redirects, then give it a place in WORK below. Projects, studies
// and websites share this list. Praxis and the Megapack deck came back on 4 December (Thomas), Advent on
// 7 December (Thomas: "Do so for ... advent site").
export const UNPUBLISHED = ['lumen', 'paula-scher-zine']

const ALL: Project[] = [
  {
    slug: 'nydex',
    name: 'Nydex',
    line: 'A trading workstation for rule-based traders',
    hero: ['A trading workstation', 'for rule-based traders'],
    claim: 'A trading workstation that carries one strategy from first scan to tax estimate.',
    thumb: 'thumbs/nydex.jpg',
    alt: 'Nydex’s sample workstation from its landing page: a ticker strip from SPY to NVDA, the Backtests menu, a 58% win rate, +0.4R a trade, 47 trades and +3.2% against SPY, a setups table for NVDA, XOM, META, AMD, CVX and TSLA with legs, bias, entry and stop, and an account curve',
    tags: ['product', 'engineering'],
    facts: ['Product design and front-end build, solo', '2026', 'Figma, React, Vite, Supabase, Cloudflare, Claude Code', 'Rule-based traders'],
    links: [['Live demo', 'https://nydex.takramer.workers.dev']], // Part 14 (Thomas): a working demo, not a launched product with users
    title: 'Nydex: trading workstation, built solo | Thomas Kramer',
    description: 'Nydex, a trading workstation Thomas Kramer designed and built solo: save a strategy once, then scan, backtest, trade and estimate tax with it.',
    // The lede shows under the claim on a case with a top (Thomas, after the demo: the cuts went too far). It
    // keeps what Overview's What I did said and the top does not; paper only and no advice are the top's trade-off.
    lede: "I designed and built Nydex solo so a trader’s rules stay intact in one place. Save a strategy once, and the same logic scans your watchlist, runs against history, places paper trades, and estimates the tax bill.",
    problem: "I have followed markets and public companies for years, and I watched rule-based traders lose ground to scattered workflows far more often than to missing data. A setup ends up split across screenshots and notes. Parameters drift between historical backtests and live scans. The tax hit of active trading stays hidden until April. Most web trading terminals make it harder still: indicator panels pile up, live prices nudge columns sideways, and the screen turns noisy right when you need a clear head.",
    impact: "I designed and built Nydex solo so a trader’s rules stay intact in one place. Save a strategy once, and the same logic scans your watchlist, runs against history, places paper trades, and estimates the tax bill. For now, Nydex trades on paper only and blocks live broker keys. It is not a broker and gives no financial advice.",
    // The result leads with the tests, not "0 layout shift": how that was measured is still open (3 December).
    top: { problem: "A trader’s rules drift between backtest, live scan and tax time.", call: "One written spec drives every control and every line of scoring code.", tradeoff: "Paper trading only. Live broker keys are blocked; Nydex is not a broker and gives no financial advice.", result: "439 tests on every push." },
    story: [{"h": "Clearing the screen", "tab": "Process", "p": ["Before locking in a visual direction, I stayed up and built six interactive prototypes across three concepts in one evening to see how dense tables held up under real scanning pressure. The early drafts tried to do too much. I cut a crypto widget that stole focus, pared closing a position down to two clear steps, and brought dollar figures to the front.", "From that round came one intentional rule for the whole app: green and red mean profit, loss, and direction alone. A flat ticker stays plain ink. Setting that limit before designing the full screens saved more rework than any component library did."]}, {"h": "Catching silent bugs", "tab": "Build", "p": ["Building financial software with Claude Code kept me humble. Code can compile cleanly while quiet math errors slip underneath. Early in the build, an on-screen slider could fall out of sync with the scoring engine, live price updates pushed text horizontally, and scanning a full watchlist risked stalling the browser tab.", "A calm screen fails its core function if a user cannot trust the math behind it. Because one written spec drives every control, Nydex will not draw a slider for a threshold a strategy does not use (like MACD volume).", "Then I tightened the front end with measurable precision:"], "li": ["Set all price columns to tabular numerals so live ticks never shift the layout.", "Moved the 650 ms watchlist scan into a Web Worker, off the main thread.", "Built the UI on 83 design tokens across desktop and a dedicated phone layout (bottom tab bar, scan results first, Save and Run Scan docked above the bar, and each setup inside a sheet).", "Audited the app against Nielsen’s usability heuristics (27/40 on the first pass) and fixed all three P1 issues.", "Automated WCAG AA contrast checks (at least 4.5:1) on every light and dark text-to-surface pair."]}, {"h": "439 automated tests", "tab": "Testing", "p": ["When money math is on the screen, eyeballing a build is never enough. I wrote a test for every rule Nydex must not break, and every push to main runs the linter, every test and a full build.", "The engine never counts a win on a bar that also touched the stop-loss, and it cuts risk in half on setups under 2:1. On the tax side, Nydex flags 30-day wash-sale candidates across all 50 states and DC and states plainly what the estimator does not model. Billing and auth fail closed: unsigned Stripe webhooks are rejected and OAuth states burn after one use."], "table": [["Suite", "Tests", "What it covers"], ["Charts and interface", "148", "Charts, 3-line morphing icons, dialogs, keyboard focus, contrast tokens, formatting"], ["Trading engine", "124", "Indicator math, scans, pre-trade sizing caps, auto-trader safety latches"], ["Server and billing", "68", "Stripe webhooks, fail-closed rate limits, plan enforcement, account deletion"], ["Tax and trade log", "56", "Capital gains, $3,000 loss carryforward, SEC fees, FIFO fill matching"], ["Sync and data", "38", "Cloud ownership isolation, earnings drift briefs, ICS calendar exports"], ["Real browser (E2E)", "5", "Terms gate, rail navigation, settings sheet, standalone legal pages"]], "link": ["All test names, by file", "/nydex-tests.txt"]}],
    // After the demo (3 December): the figures are back, as on the live site, so the bullet no longer says
    // "0 layout shift" and the chapter no longer counts the files. How "0 layout shift" was measured is still
    // open. The test names stay in /nydex-tests.txt, so the 439 opens no proof here.
    figures: [["0", "layout shift"], ["439", "automated tests across 59 files"]],
    // After launch (audit, 3 December): what the work gives the people who use it, then what to measure next. No new figures.
    // The lines for traders and on live keys went: the claim, the top and the chapter say them.
    outcomes: ["For safety: the auto-trader starts off on every page load and refuses an order when it cannot read the account.", "Next to measure: whether a new user finishes a first scan and backtest without help, and comes back the next week."],
    // Sources: the vault's Nydex page (the color rule) and this entry's credit and figures. The
    // third point was cut (Thomas, 15 November).
    learned: ["With Claude Code handling the implementation, writing a clear spec became the real design work. A change moved only as fast as I could state what the product should do, and 439 tests turned each review into a clear pass or fail."],
    gallery: [
      // Landing page and phones recaptured 18 November after the mobile revamp: the landing page live, the app's phone
      // screens from origin/main in preview mode, sample prices (preview runs only in a dev build). The display shots of
      // the app are from 11 November; they had not changed. The phones run as rows of three: a lone phone pairs with a display at real size and comes out too small to read.
      { at: 0, caption: "Landing page", shots: [{ src: 'nydex/mock/n3-landing.png', alt: 'Nydex’s landing page in Safari on a MacBook, with sample figures: the headline A workstation for rule-based trading, Create free account and Log in buttons, a fact list that opens with Free. Pro is $30 a month and ends with Built for desktop and phone browsers, and a sample workstation showing a 58% win rate, 1.6R average R/R, 47 trades and +3.2% against SPY' }] },
      { at: 0, caption: "Workflow: scan and backtest", shots: [{ src: 'nydex/mock/n3-workflow-scan-backtest.png', alt: 'Nydex’s landing page section One workflow, four stages, in Safari on a MacBook: the Scan stage with a scanner card and the Backtest stage with a 58% win rate, 1.6R average and an equity curve' }] },
      { lead: true, at: 0, caption: "Scan view in preview mode, running on sample prices", shots: [{ src: 'nydex/mock/n3-scan.png', alt: 'Nydex’s Scanner Config in Safari on a MacBook, with sample prices: six strategies with VWAP Confluence selected, a results table of 6 setups led by GME long at 630.73 with a 625.47 stop and 639.50 target, and GME’s legs and hourly chart beside a Buy button' }] },
      { at: 1, caption: "On a phone: landing page, scan results first, setup in a sheet", shots: [{ src: 'nydex/mock/n3-phone-landing.png', alt: 'Nydex’s landing page on a phone: the headline A workstation for rule-based trading, Create free account and Log in buttons, and a fact list that opens with Free. Pro is $30 a month and ends with Built for desktop and phone browsers' }, { src: 'nydex/mock/n3-phone-scan.png', alt: 'Nydex’s scan results on a phone, with sample prices: 6 setups with Long 3 and Short 3 filters, rows for GME, NFLX, SPY and AAPL, and a docked Save configuration and Run Scan bar above the Scan, Backtests, Positions and More tab bar' }, { src: 'nydex/mock/n3-phone-chart.png', alt: 'Nydex’s setup sheet for GME on a phone, with sample prices: two of four legs firing, entry $630.73, target $639.50 and stop $625.47, an hourly candlestick chart climbing past $600.00, and a bar docked at the bottom with risk 0.8%, reward 1.4% and the Buy button' }] },
      { at: 1, caption: "Workflow: execute and account for it", shots: [{ src: 'nydex/mock/n3-workflow-execute-tax.png', alt: 'Nydex’s landing page in Safari on a MacBook: the Execute stage with a paper positions card, the Account for it stage with a federal and state tax estimate card, and a Create free account button' }] },
      // The film (results-films, 18 November) opens the tabular-prices group, before Backtest, so the 6 groups keep their plates.
      { at: 1, caption: "In use: NFLX added and scanned in Preview on sample prices", shots: [{ src: 'nydex/clips/film.png', video: '/clips/nydex-film.mp4', film: true, alt: 'A 14 second silent film of the Nydex Scanner Config, marked Preview, fake prices: NFLX is typed into the watchlist one letter at a time, Legs needed is set to 2 or more, Run Scan fills the Results table with six setups including NFLX, and opening NFLX shows its price chart' }] },
      { at: 2, caption: "Backtest", shots: [{ src: 'nydex/mock/n3-backtest.png', alt: 'Nydex’s Backtests view in Safari on a MacBook, with sample prices: a 42.08% return against 17.49% for SPY held over 92 trades, 52.2% of them won, and a candlestick chart of AMZN’s sixth trade with its entry, exit and RSI below' }] },
      { at: 2, caption: "Tax estimate", shots: [{ src: 'nydex/mock/n3-tax-sample.png', alt: 'Nydex’s Tax / Records view in Safari on a MacBook, with ten sample paper trades: an estimated total tax of $372.18 for a single filer in North Carolina, with the federal breakdown and the state summary' }] },
      { at: 2, caption: "On a phone: backtest, positions as cards, More sheet", shots: [{ src: 'nydex/mock/n3-phone-backtest.png', alt: 'Nydex’s Backtests view on a phone, with sample prices: a +42.08% return, $1,421 from $1,000, against +17.49% for SPY held, 92 trades with 52.2% won, and a candlestick chart of AMZN’s sixth trade' }, { src: 'nydex/mock/n3-phone-positions.png', alt: 'Nydex’s Positions view on a phone, with sample prices: a $26,336 paper account with 4 open, and stacked cards for NVDA long up $482.69 and AMD long up $222.09, each with quantity, entry, price, stop and target, and the top of a META short card, down $14.53' }, { src: 'nydex/mock/n3-phone-nav.png', alt: 'Nydex’s More sheet on a phone, with sample prices: links to Strategy Library, Account Config, Sectors, Tax / Records and Settings, a System, Light and Dark theme switch, and the status line Preview, fake prices' }] },
      { at: 2, caption: "Strategy library", shots: [{ src: 'nydex/mock/n3-library.png', alt: 'Nydex’s Strategy Library in Safari on a MacBook: six strategies with VWAP Confluence open, a chart on synthetic prices marking entry at 127.26, target 135.49 and stop 122.33, and its four legs, AVWAP Reclaim, EMA Stack Bull, Volume Spike and RSI Reset' }] },
    ],
  },
  {
    slug: 'underline',
    name: 'Underline',
    line: 'Briefs on SEC filings for investors',
    hero: ['Briefs on SEC filings', 'for investors'],
    claim: "SEC filings turned into briefs an investor can verify, figure by figure.",
    thumb: 'thumbs/underline.jpg',
    alt: 'Underline’s Today screen in light mode: the sentence Brief me on AAPL for Q3 2026 with a Generate brief button, the quarter’s market figures, and Read these free, five columns for AAPL, MSFT, NVDA, GOOGL and AMZN ranked by market value',
    tags: ['product', 'engineering'],
    facts: ['Product design and front-end build, solo', '2026', 'Figma, React, Vite, Supabase, Cloudflare, Claude Code', 'Investors who read SEC filings'],
    links: [['Live demo', 'https://underline.takramer.workers.dev']], // Part 14 (Thomas): a working demo, not a launched product with users
    title: 'Underline: SEC filings made readable | Thomas Kramer',
    description: 'Underline turns SEC filings into research briefs, from quarterly reports to the S-1 a company files to go public. Thomas Kramer designed and built it solo.',
    // Shown under the claim (after the demo, 3 December); its last sentence is the top's call and the trust outcome.
    lede: "I designed and built Underline solo for people who care about getting the numbers right. Name any US-listed company and quarter, or pull up an IPO’s S-1, and Underline builds a brief live from the SEC filing.",
    problem: "An investor tracking 10 to 30 stocks knows how to read a 10-Q, yet most weeks do not leave an hour and a half to pull one out of EDGAR just to see if the quarter changed the story. AI summaries move faster, until a single invented figure breaks trust and sends you straight back to the raw filing.",
    impact: "I designed and built Underline solo for people who care about getting the numbers right. Name any US-listed company and quarter, or pull up an IPO’s S-1, and Underline builds a brief live from the SEC filing. Every figure traces back to its source line, and any sentence written by a model sits visibly apart from the audited numbers.",
    top: { problem: "An investor has no hour and a half for each 10-Q, and one invented figure breaks trust in a summary.", call: "Every figure traces to its line in the filing.", tradeoff: "A metric the filing leaves out shows as a blank, never a guess.", result: "61 to 0 blocking errors in the same 12\u00a0briefs." },
    story: [{"h": "Two hard resets", "tab": "Process", "p": ["Underline’s reliability came from tearing down work that was not good enough.", "First, I checked 12 briefs across six companies line by line against their raw SEC filings and logged every blocking error. Figures had drifted from their source tables, operating results mixed with accounting marks, and each brief fired 9 separate API calls to load. Fast wrong numbers waste a reader’s trust, so I tore out the data layer, rebuilt it around strict source checks, and re-ran the exact same 12 briefs. A brief now loads in about 450 ms cold, 75 ms warm.", "Second, four weeks after launching my first design system (Ink & Paper), I stepped back and saw it looked like a generic AI template. I threw it out, built Issue, and later replaced Issue in November 2026 with Plates, a calmer typographic system shaped around dense 10-Q and S-1 tables in both light and dark themes."]}, {"h": "Rules for honest reading", "tab": "System", "p": ["Each brief opens with the plain-English answer and the two figures behind it, so its main function works in seconds.", "I kept the visual system strictly intentional: grades pair a letter with color so color never carries meaning on its own, and every button stays in neutral ink so the app never nudges a reader to buy or sell. For IPOs, the S-1 reader splits a company’s loss into core operating results and accounting marks, line by line from the filing’s own tables with financial precision. On phones, a sticky bar switches between Glance and Full beside a contents sheet for long filings, and every light and dark color pair passes automated WCAG AA contrast checks alongside reduced-motion support."]}],
    learned: ["Scrapping a finished design system a month after launch was humbling, yet working inside real SEC tables showed flaws that static Figma frames never caught. Parsing real S-1 disclosures pushed the interface to get quieter and far more exact."],
    credit: "I wrote every spec, audited the filings against EDGAR, and reviewed each change; I\u00a0built Underline with Claude Code.",
    // After the demo (3 December): the figures are back under the top. Part 12: 61 to 0 is the top's result and a
    // Results figure; the load time and the 9 calls stay in Two hard resets, which no longer counts the 61 errors. The lines for readers and on blanks stay out (the top and Rules for honest reading say them).
    figures: [["61 to 0", "blocking errors in the same 12 test briefs, before and after I rebuilt the data layer"], ["9 to 1", "API calls behind a brief"]],
    outcomes: ["For trust: model-written sentences sit apart from audited numbers.", "Next to measure: how often readers open a figure’s source, and whether briefs on new filings hold at zero blocking errors."],
    gallery: [
      // Recaptured 18 November after the mobile revamp, live and signed out. The IPO plates read Anthropic, PBC's
      // S-1/A (filed 17 November); the Meta brief was built live that day through the home form, its one model call.
      // Anthropic's capitalization table and the three numbered sections after it are Pro only, so not shown.
      // Part 12: the Today screen is the hero, so its laptop plate is gone (git has it). The film's poster is its 7 s frame,
      // the brief's Key financials whole (Part 13: the 4 s frame cut a row of figures at its foot).
      { at: 1, caption: "IPO filings: finding Anthropic", shots: [{ src: 'underline/mock/u3-ipo.png', alt: 'Underline’s IPO filings page in Safari on a MacBook: a short note on what an S-1 hides, ANT typed in the search field beside a Find filing button, and a Which company? list with Anthropic, PBC first, above Antero Resources, Antero Midstream, Anterix and Anteris Technologies' }] },
      { at: 1, caption: "Anthropic’s S-1: the loss, line by line", shots: [{ src: 'underline/mock/u3-ipo-ant-01.png', alt: 'Underline’s reading of Anthropic’s S-1/A in Safari on a MacBook: a net loss of $104.0B for the nine months to September 30, 2026, $94.3B of it, 90.7%, fair-value marks, against revenue of $33.2B and an operating loss of $1.26B, with a bar for each line from revenue to net loss' }] },
      { at: 1, caption: "The offer", shots: [{ src: 'underline/mock/u3-ipo-ant-02.png', alt: 'Underline’s Anthropic S-1 reading in Safari on a MacBook, The offer: ticker ANT, a price range of $70 to $78 a share, an implied value of $916.1B to $1.02T, revenue of $35.3B over the last twelve months, a price to sales of 26.0x to 28.9x and a price to earnings of n/m after a net loss over the year' }] },
      { at: 0, caption: "Quarter by quarter", shots: [{ src: 'underline/mock/u3-ipo-ant-03.png', alt: 'Underline’s Anthropic S-1 reading in Safari on a MacBook, Quarter by quarter: seven bars of quarterly revenue rising from $376M in March 2025 to $17.0B in September 2026, with an operating loss under every quarter but June 2026, which made $974M, above a Pro box for Before and after the offering' }] },
      { at: 1, caption: "S-1 reading on a phone: the loss, the offer, and bars as a table", shots: [{ src: 'underline/mock/u3-phone-ipo-ant.png', alt: 'Underline’s reading of Anthropic’s S-1/A on a phone: the ANT and S-1/A tags and filing date, an All filings button, the net loss sentence, and revenue of $33.2B beside an operating loss of $1.26B in a two-column grid' }, { src: 'underline/mock/u3-phone-ipo-ant-offer.png', alt: 'Underline’s Anthropic S-1 reading on a phone, The offer in cream on black: ticker ANT, $70 to $78 a share, an implied value of $916.1B to $1.02T, revenue of $35.3B over the last twelve months, a price to sales of 26.0x to 28.9x and a price to earnings of n/m' }, { src: 'underline/mock/u3-phone-ipo-ant-section.png', alt: 'Underline’s Anthropic S-1 reading on a phone, Quarter by quarter: a four-column table of seven quarters from March 2025 to September 2026, revenue rising from $376M to $17.0B beside the operating and net lines' }] },
      // The film (results-films, 18 November) closes the load-time group, after the S-1 phones: 13 plates keep 6 groups of 2 plus this one.
      { at: 0, caption: "In use: AAPL typed on Today, brief opened", shots: [{ src: 'underline/clips/film-brief.png', video: '/clips/underline-film.mp4', film: true, alt: 'A 15 second silent film of Underline’s Today screen: AAPL is typed into the Brief me on field one letter at a time, Generate brief is pressed and shows Working, and the Apple Q3 2026 brief opens with a C grade, 68 of 100, then scrolls through the key financials and the scorecard and back to the top' }] },
      { lead: true, at: 0, caption: "Earnings brief built live: Meta Q3 2026", shots: [{ src: 'underline/mock/u3-brief-01.png', alt: 'Underline’s Meta Q3 2026 brief in Safari on a MacBook: the headline Sales grew fast while profit shrank, a C grade at 68 of 100, revenue of $64.60B up 26.1% and a flow diagram from revenue to a 20.1% operating income, beside a numbered In this brief list in the rail' }] },
      { at: 1, caption: "On a phone: the brief, its contents sheet, and the calendar", shots: [{ src: 'underline/mock/u3-phone-brief.png', alt: 'Underline’s Meta Q3 2026 brief on a phone: a META · Q3 2026 bar with Glance and Full, the headline Sales grew fast while profit shrank, a C grade at 68 of 100, Save as PDF and Add to watchlist buttons, and revenue of $64.60B, a 79.3% gross margin, a 20.1% operating margin and $3.83 EPS in a grid' }, { src: 'underline/mock/u3-phone-contents.png', alt: 'Underline’s In this brief sheet on a phone, open over the Meta brief: every row numbered, from i The signal and ii Key financials down to xiii Management signals' }, { src: 'underline/mock/u3-phone-calendar.png', alt: 'Underline’s earnings calendar on a phone: the week of November 16 to 20, 2026 with arrows, this week and a PRO tag on one line, a Find a company field, All 148, Watchlist 0 and Has estimates 137 filters, and a note that Pro opens the four weeks either side' }] },
      { at: 0, caption: "Key financials", shots: [{ src: 'underline/mock/u3-brief-02.png', alt: 'Underline’s Meta brief in Safari on a MacBook, Key financials in cream on black: revenue of $64.60B, a 79.3% gross margin, a 20.1% operating margin, diluted EPS of $3.83, cash of $11.22B and nine-month free cash flow of $13.82B' }] },
      { at: 0, caption: "Scorecard", shots: [{ src: 'underline/mock/u3-brief-03.png', alt: 'Underline’s Meta brief in Safari on a MacBook, Scorecard: five bars scored 86, 56, 60, 64 and 74 for revenue quality, margin trajectory, balance sheet, management credibility and forward visibility, above the Hindsight table' }] },
      { at: 0, caption: "Earnings calendar", shots: [{ src: 'underline/mock/u3-calendar.png', alt: 'Underline’s earnings calendar in Safari on a MacBook for November 16 to 20, 2026: All 148, Watchlist 0 and Has estimates 137 filters, a note that Pro opens the four weeks either side, and five day columns of the companies reporting, each with its revenue and EPS estimates, with Wednesday marked today' }] },
      // Part 12: Dark theme and Quarter by quarter (a dense S-1 table) show Two hard resets' rebuilt system, so the two sections carry about the same.
      { at: 0, caption: "Dark theme", shots: [{ src: 'underline/mock/u3-dark.png', alt: 'Underline’s reading of Anthropic’s S-1/A in the dark theme, in Safari on a MacBook: the $104.0B net loss sentence in cream on black, with the revenue bar in blue and the net loss bar in red' }] },
    ],
  },
  {
    slug: 'grace-one-church',
    name: 'Grace One Church',
    line: 'A church website for first-time visitors',
    hero: ['A church website', 'for first-time visitors'],
    claim: "Replacing a scattered bulletin board with a clear path to a first Sunday.",
    thumb: 'thumbs/grace-one-church.jpg',
    // Part 14 (Thomas: "for the grace one main thumbnail video I just want that hero video section"): the cards show the live
    // home page's first screen at 1200 x 800, 2x, nav and Welcome to Grace One over its film (the first frame), without the hero's own
    // pause button, which showed beside the card's Play pill; Home and /work play the film (clips/grace-one-hero-card.mp4). The case keeps Your first Sunday: its Fig. 01 already opens on this hero.
    cover: 'covers/grace-one-church.jpg',
    alt: 'Your first Sunday on the Grace One Church site: three numbered steps on a timeline, Before you come, Park and walk in, and Check in your kids, each with a photo of the parking lot, the front door or the kids’ room',
    tags: ['brand', 'product'],
    facts: ['Creative direction, design, media and Framer build', '2025 to 2026', 'Figma, Framer, Claude Code', 'Grace One Church, English Ministry'],
    with: 'Elders, deacons, pastor, staff and ministry leaders', // Working with church leaders, in its words
    title: 'Grace One Church website redesign | Thomas Kramer',
    description: 'Thomas Kramer redesigned Grace One Church’s English Ministry website around first-time visitors and built it in Framer, with one clear next step on every page.',
    // Shown under the claim (after the demo, 3 December); the two actions on every page are the top's call.
    lede: "I redesigned and built the site in Framer as a warm, straightforward front door. A newcomer can confirm when and where to come, walk through what Sunday morning looks like step by step, and find the right ministry for their age group.",
    problem: "Walking into a church you have never visited takes real effort. Grace One Church’s old English Ministry website accidentally made that first step harder. Service times and ministry info were scattered, out of date, and written for insiders, while the main connect form sat alone on its own Google Form page. Someone who found the church online had to piece together basic answers on their own.",
    impact: "I redesigned and built the site in Framer as a warm, straightforward front door. A newcomer can confirm when and where to come, walk through what Sunday morning looks like step by step, find the right ministry for their age group, and reach the same two actions (Plan Your Visit or Connect) at the bottom of every page.",
    top: { problem: "A first-time visitor had to piece together when and where to come.", call: "Every page ends on the same two steps: Plan Your Visit or Connect.", tradeoff: "18 pages mapped, 14 built. I advised the church to hold launch until six defects were fixed.", result: "2.9 pages a visit across 275 visits, 6 Nov to 5 Dec 2026. Staff change times and events without a designer." },
    story: [{"h": "Holding launch to get it right", "tab": "Launch", "p": ["An active, multigenerational church has a lot of good ministries to share, and pages fill up fast. Late in the build, I audited all 14 staging pages on desktop and mobile, logged six P0 defects, and advised the church to hold launch until every single one was fixed.", "Stepping back let me cut visual clutter and shape the home page into one functional sequence: welcome, worship, weekly rhythm, ministries, and connection. Every section answers a real question a guest brings."]}, {"h": "Working with church leaders", "tab": "People", "p": ["Nobody knows a congregation’s heart better than the people who care for it every week. I worked through rounds of feedback with the Elders, Deacons, Pastor, Staff, and Ministry Leaders, turning a 17-message stakeholder thread into one prioritized change table.", "Translating impressions of warmth, tone, and welcome into concrete edits to copy, type, and layout was the hardest part of the project. Those candid conversations made the site sound like Grace One, not a template."]}, {"h": "Real people, no stock photos", "tab": "Photography", "p": ["People often decide if they feel comfortable visiting a room by what they see online first. Stock photography creates instant distance. I brought my camera and drone to the church, shot original photos and footage of the congregation and building, and edited the welcome film myself so guests see real faces before they ever park on Sunday."]}, {"h": "Precision built for handoff", "tab": "Handoff", "p": ["Good stewardship means leaving the church team able to run the site without me. I built every page from modular Framer components, adding custom code only where Framer hit its ceiling (the spinning missions globe and live Eastern-time schedule).", "Before launch, I ran a precision pass across every layer and replaced 11 ad hoc spacing values with one 8-point scale."]}],
    learned: ["Pausing late in the build to hold launch and fix six P0 defects mattered more than any extra polish. Listening carefully to church leaders turned subjective feedback into practical layout changes, and handing over a clean component library keeps the site healthy long after launch."],
    credit: "The logo belongs to the church; creative direction, original media, design, and Framer build are mine.",
    links: [['Live site', 'https://graceonechurch.org']],
    // After the demo (3 December): the figures read as on the live site again, under the top that sums them up;
    // the layer count moved here from Precision built for handoff. The 36 components' six groups stay in their
    // proof panel only.
    // Framer Analytics, read 5 December (.scratch/staff-teardown/grace-one-analytics.md): the plan keeps 30 days.
    // Two a row from 900 (site.css): "865 to 0" needs the first slot's nine columns, so it opens the second row.
    figures: [["2.9", "pages per visit across 275 visits, 6 Nov to 5 Dec 2026 (Framer Analytics)"], ["14", "live pages at graceonechurch.org, trimmed from 18 mapped and tested in Figma", "pages"], ["865 to 0", "off-scale spacing values across 10,394 Framer layers"], ["36", "reusable Framer components, so church staff can update Sunday times, events, or leader cards in one place", "components"]],
    outcomes: ["Next to measure: Plan Your Visit requests, and how many first-time guests say they found the church online."],
    gallery: [
      // Part 13: the Home page plate is gone (git has it): the welcome film opens on the same hero, so it leads.
      // Part 12: plates stand with the section they show: the welcome film and the GO Kids photos under Real
      // people, the custom code (schedule, globe) and the components for handoff under Precision built for handoff.
      { at: 2, caption: "In use: welcome video to GO Kids programs", shots: [{ src: 'grace-one/clips/flow.png', video: '/clips/grace-one-flow.mp4', film: true, alt: 'A 14 second silent film of the Grace One Church site: the home page opens on the welcome video, scrolls past the verse of the year through the four steps of Your first Sunday, the Ministries menu opens, and the GO Kids page scrolls from its group photo down to Our programs' }] },
      { at: 0, caption: "Our ministries on the home page", sheet: true, shots: [
        { src: 'grace-one/components/ministries-2x.png', label: 'Desktop, 1440 px', alt: 'Grace One Church’s Our ministries section on a desktop: eight ministries in a ruled list four across, from GO Kids to Not sure yet?, each with a colored bar on the left, who it is for and an arrow' },
      ] },
      // Part 12: the hero is Your first Sunday, so its plate is gone (git has it): each picture once a page.
      { at: 1, caption: "Sections from the Sundays and Give pages", sheet: true, shots: [
        { src: 'grace-one/components/sunday-morning-2x.png', label: 'Your Sunday morning', alt: 'Your Sunday morning section: three times in large serif numerals, 9:15 a.m. GO Kids and SURGE, 9:30 a.m. Adult Sunday School and 11:00 a.m. Worship, each with a short note, then links to GO Kids, GO Youth and the livestream' },
        { src: 'grace-one/components/ways-to-give-2x.png', label: 'Three simple ways to give', alt: 'Three simple ways to give section: Online, By text and By check cards side by side, with a Give online button, four sample giving texts and the mailing address' },
      ] },
      { at: 1, caption: "Questions on the Sundays page and beliefs on the About page", sheet: true, shots: [
        { src: 'grace-one/components/good-to-know-2x.png', label: 'Good to know', alt: 'Good to know section: five questions in a ruled list, the first two open to show their answers about kids during worship and the English service, and an email link for other questions' },
        { src: 'grace-one/components/beliefs-2x.png', label: 'What we believe', alt: 'What we believe section: eight beliefs in a ruled list, The Bible and God open to show the statement and its scripture references in grey, the rest closed with a plus' },
      ] },
      { at: 2, caption: "2026 verse of the year and GO Kids programs", sheet: true, shots: [
        { src: 'grace-one/components/verse-and-vision-2x.png', label: 'Our 2026 verse of the year', alt: 'The church’s 2026 verse of the year, Exodus 28:36 to 38, beside a blue rule, and below it Who we are: one church with English and Mandarin congregations in the same building, with a More about us link' },
        { src: 'grace-one/components/our-programs-2x.png', label: 'Our programs', alt: 'Our programs section on the GO Kids page: six cards in two rows, from Little ones to Friday program, each with its ages or day in grey and a Details link' },
      ] },
      { at: 3, caption: "Weekly schedule on the home page, with a custom code override that highlights today’s day in New York time", sheet: true, shots: [
        { src: 'grace-one/components/schedule-2x.png', label: 'Weekly schedule', alt: 'Grace One Church’s weekly schedule: Sunday to Saturday in serif type, each day’s times, events and places, with the ministry name in its own color and an arrow; Thursday carries a small Today label' },
      ] },
      { at: 3, caption: "Missions globe, a custom code component that spins and marks where the church’s missionaries serve", sheet: true, shots: [
        { src: 'grace-one/clips/globe.png', video: '/clips/grace-one-globe.mp4', label: 'Our missionaries', alt: 'A clip of the Our missionaries section: a short paragraph beside a dark blue globe that turns from Africa to East Asia, its labelled markers such as Ukraine, the UAE, Taiwan, Japan and Indonesia moving with it' },
      ] },
      { at: 1, caption: "Annual events and leader cards on the About page (photo or initials, role, contact link, and Read bio)", sheet: true, shots: [
        { src: 'grace-one/components/event-cards-2x.png', label: 'Annual events', alt: 'Three event cards from the Events page: Chinese New Year, CRC and Fall Festival, each with its time of year in small grey capitals and a short description, CRC with a Register link and Fall Festival with a Volunteer link' },
        { src: 'grace-one/components/staff-2x.png', label: 'Pastors and staff', alt: 'Five leader cards in a row: Rev. Bill Smith, Adam Shao, Anne-Marie Wilson shown by her initials, Rickie Zheng and Yanyan Yang, each with a role and a contact link (an email, or Mandarin Ministry for Adam Shao), Yanyan Yang’s reading Email the office, all but hers with a Read bio link' },
      ] },
      { at: 3, caption: "Desktop footer alongside the mobile menu and footer", sheet: true, shots: [
        { src: 'grace-one/components/footer-2x.png', label: 'We’ll save you a seat', alt: 'Grace One Church’s footer on a desktop: We’ll save you a seat with the service time, address and a See the rest of Sunday morning link, four link columns, the logo, social icons and a newsletter sign-up' },
        { src: 'grace-one/components/menu-3x.png', label: 'Menu, phone', alt: 'The phone menu open: Sundays, Ministries, About, Give and 中文事工 in large serif type, a Plan your visit button and a Connect link, then the service time and address' },
        { src: 'grace-one/components/footer-3x.png', label: 'Footer, phone', alt: 'The footer on a phone: the same visit details and link, the link columns two across, the logo, social icons and the newsletter sign-up' },
      ] },
    ],
  },
  {
    slug: 'praxis',
    name: 'Praxis',
    line: 'Gen Z finance app',
    claim: "Budgeting, daily student-loan interest, and five account types in one calm app.",
    result: 'A financial hub that gives Gen Z one view of their money, with insights and lessons.',
    thumb: 'thumbs/praxis.jpg',
    cover: 'covers/praxis.jpg',
    alt: 'Praxis site on a MacBook Pro: the headline Budget As Easy As Pie, a budget pie chart and recent transactions',
    tags: ['product'],
    facts: ['Product design, creative direction', '2024', 'Figma', 'Class project, UNC Charlotte'],
    title: 'Praxis: Gen Z finance app | Thomas Kramer',
    description: 'Praxis is a Gen Z finance app and marketing site that Thomas Kramer designed and prototyped in Figma for a class project.',
    // The 60-second top (Thomas, 4 December: on every project with the material), built from this page's
    // own words; the lede keeps what the top does not say.
    lede: "For a UNC Charlotte product design class, I designed Praxis to make everyday money tracking straightforward and calm.",
    top: { problem: "Many young adults juggle checking, savings, a credit card, student loans and an early brokerage account with no single view of how it adds up.", call: "Every balance in one hub, opening on a starter checklist that walks beginners through basic habits first.", tradeoff: "One semester forced clear scope cuts: onboarding stays broad, so users can skip basics and link accounts later.", result: "An interactive app prototype and a SaaS marketing site in Figma, for a class; not built in code." },
    prototypes: [
      ['App', 'https://www.figma.com/proto/NjZuxqXeMG89kduUX8mheJ/Praxis_App?node-id=16-39&viewport=653%2C-560%2C0.31&t=CBmIPUwMk9cxcLVP-1&scaling=scale-down&content-scaling=fixed&starting-point-node-id=16%3A39&show-proto-sidebar=1&page-id=0%3A1'],
      ['Website', 'https://www.figma.com/proto/ZYuFAxuQDD9IFtthToap0L/Praxis_Web?node-id=42-506&viewport=-348%2C483%2C0.12&t=t529wrgz9euOjxEa-1&scaling=scale-down&content-scaling=fixed&starting-point-node-id=42%3A506&page-id=0%3A1'],
    ],
    problem: "At nineteen, I took a real interest in personal finance. Learning how credit cards, budgets, and steady saving worked gave me firmer footing through college. Talking with friends, though, I noticed how stressful money felt when you were starting out. Many young adults manage a checking account, savings, a credit card, student loans, and an early brokerage account with no single view of how it all adds up.",
    impact: "For a UNC Charlotte product design class, I designed Praxis: a brand direction, interactive mobile app prototype, and SaaS marketing site built to make everyday money tracking straightforward and calm. It is a class prototype in Figma, not built in code.",
    story: [{"h": "Taking the edge off checking your money", "tab": "Process", "p": ["When money already feels heavy, dense spreadsheets make people close the app. I gave Praxis softer proportions and direct hierarchy so checking your numbers feels steady and manageable.", "I started with wireframes, built a shared component set, and ran project-scale A/B tests in Figma to make sure the most important number jumped out right away. That focus kept every screen functional even during a ten-second check-in.", "The app opens on an intentional starter checklist that walks beginners through basic habits first, with deeper guides tucked into Discover for anyone who wants to read more. On the budget screen, a pie chart updates in real time next to recent transactions so you see what is left without mental math. The student-loan view spells out each loan’s balance, accrued interest, daily interest, and due date with clear precision. Checking, savings, credit card, brokerage, and retirement balances sit in one hub, paired with monthly spending trends and an AI summary that points out patterns and next steps."]}, {"h": "Explaining the product plainly", "tab": "Website", "p": ["Once the app flow held together, I designed a SaaS marketing website to introduce Praxis to skeptical first-time users in plain language, walking through each feature without financial jargon."]}, {"h": "Honest trade-offs", "tab": "Looking back", "p": ["One semester forced clear scope cuts. To keep onboarding fast, I kept the opening checklist and goal prompts broad so users could skip basics they already knew and link accounts later. With more time, I would tailor setup more closely to a user’s exact debt and savings stage, and build dedicated submenus for several features that came up late in the term while designing the marketing site."]}],
    // App from Thomas's 3x Figma phone exports (round 11, the five screens he chose); site from the 1728 HiFi export cut into sections (round 10).
    gallery: [
      {
        at: 0, caption: "The app: Start checklist, real-time Budget, and Categories",
        shots: [
          { src: 'praxis/mock/p-01-start.png', alt: 'Praxis start screen: the Praxis mark over a purple gradient, the line Financial Freedom Tomorrow, and Sign Up and Log In buttons, on a phone', label: 'Start' },
          { src: 'praxis/mock/p-02-budget.png', alt: 'Praxis October budget: a ring chart of $1,746 spent of $2,050 above recent transactions, on sample data, on a phone', label: 'Budget' },
          { src: 'praxis/mock/p-03-categories.png', alt: 'Praxis categories: progress bars for rent, meals out, wants, grocery, shopping and miscellaneous, on sample data, on a phone', label: 'Categories' },
        ],
      },
      {
        at: 0, caption: "Profile insights (monthly trends and AI summary) and Discover",
        shots: [
          { src: 'praxis/mock/p-05-profile-insights.png', alt: 'Praxis profile: total and monthly spend, budget bars, the top category and an insight on spending, on sample data, on a phone', label: 'Insights' },
          { src: 'praxis/mock/p-06-discover.png', alt: 'Praxis Discover screen: a basics checklist and habits for a first-time user, on a phone', label: 'Discover' },
        ],
      },
      { at: 1, caption: "It’s Time To Start Adulting", shots: [{ src: 'praxis/mock/p-site-01-hero.png', alt: 'Praxis site hero on a laptop: It’s Time To Start Adulting, master your money today for financial freedom tomorrow' }] },
      { at: 1, caption: "Budget As Easy As Pie", shots: [{ src: 'praxis/mock/p-site-02-budget.png', alt: 'Praxis site budget section on a laptop: the budget pie and a list of recent transactions' }] },
      { at: 1, caption: "Student loans, day by day", shots: [{ src: 'praxis/mock/p-site-03-loans.png', alt: 'Praxis site loans section on a laptop: two student loan cards with balance, interest accrued, daily interest and the payment start date' }] },
      { at: 1, caption: "Every account in one hub", shots: [{ src: 'praxis/mock/p-site-04-accounts.png', alt: 'Praxis site accounts section on a laptop: banking, savings, credit card and brokerage cards with their balances' }] },
      { at: 1, caption: "X-Ray Analysis: trends, statistics, and an AI summary", shots: [{ src: 'praxis/mock/p-site-05-x-ray.png', alt: 'Praxis site X-Ray Analysis section on a laptop: cards for monthly trends, August statistics and an AI insight' }] },
    ],
  },
  {
    slug: 'healthy-campus-week',
    name: 'Healthy Campus Week',
    line: 'Campus wellness week, hand-drawn for students',
    hero: ['Campus wellness week,', 'hand-drawn for students'],
    claim: "Hand-drawn illustration for five days of campus wellness, built on a strict schedule grid.",
    thumb: 'thumbs/healthy-campus-week.jpg',
    cover: 'hcw/05-hcw-week-1-tv-16x9-3840x2160.png',
    alt: 'Healthy Campus Week, Sep 18 to 22, on a TV screen in the rec center: hand-drawn icons for Green Living, Free Eats, Half Day Cycle, Mindful Living and Green Eats',
    tags: ['brand'],
    facts: ['Art direction, illustration, campaign design', '2023', 'Procreate, Linearity Curve, Illustrator', 'University Recreation, UNC Charlotte'],
    title: 'Healthy Campus Week: hand-drawn campaign | Thomas Kramer',
    description: 'Healthy Campus Week 2023 for University Recreation at UNC Charlotte: five themed days and one hand-drawn icon set, art directed by Thomas Kramer.',
    // The 60-second top (Thomas, 4 December: on every project with the material), built from this page's
    // own words; the lede keeps what the top does not say.
    lede: "As the sole creative lead during my shifts at University Recreation (UREC), I stepped outside the usual templates for campus TVs, Instagram Stories, email, a web banner, and printed pieces.",
    top: { problem: "Five sensitive, very different topics in five days called for warmth and respect, not a stiff institutional flyer.", call: "I drew the whole week by hand and locked every date and place onto one precise grid.", tradeoff: "Warmth over strict geometry: a few icons drifted too abstract from the everyday objects they stood for.", result: "140,000 impressions, and a brand guide handed off so other UREC designers could extend the campaign." },
    problem: "University Recreation at UNC Charlotte usually works inside formal university brand templates. Those templates fit routine announcements, yet Healthy Campus Week 2023, from NIRSA (the national association for collegiate recreation), covered five sensitive, very different topics in five days: sustainability, the campus food pantry, a cycling challenge, mental health counseling, and healthy eating. Inviting a student to visit a food pantry or reach out to counseling calls for real warmth and respect, not a stiff institutional flyer.",
    impact: "As the sole creative lead during my shifts at University Recreation (UREC), I stepped outside the usual templates and drew the entire week by hand across campus TVs, Instagram Stories, email, a web banner, and printed pieces.",
    learned: ["Stepping away from strict geometry stretched my range, and students responded to the warmer tone across UREC’s channels. Looking at the set with older eyes now, a few hand-drawn icons drifted slightly too abstract from the everyday objects they stood for, a good reminder that warmth still has to read instantly."],
    learnedH: "Looking back",
    story: [{"h": "Hand-drawn warmth, strict grid underneath", "tab": "System", "p": ["The look started with Sharpies and sketch paper between tasks at UREC. I cleaned up the sketches in Procreate, rebuilt clean vector shapes in Linearity Curve, and assembled the rollout in Illustrator.", "Drawing the icons by hand was an intentional break from formal campus graphics. Expressive art can easily drown out dates and locations across wide lobby monitors and vertical phone screens, so I locked every piece of type and schedule info onto one precise grid. Each day carried its own color and theme while remaining functional for a student glancing up between classes."], "table": [["Day", "Theme", "Focus"], ["Monday", "Green Living", "Sustainability event where students built micro-green habitats"], ["Tuesday", "Free Eats", "Promoting the Jamil Niner Food Pantry for students facing food insecurity"], ["Wednesday", "Half-Day Cycle", "NIRSA’s largest national physical activity challenge"], ["Thursday", "Mindful Living", "Connecting students with Counseling and Psychological Services (CAPS)"], ["Friday", "Green Eats", "Practical habits for a cleaner, more balanced diet"]]}],
    figures: [["140,000", "impressions across social media, campus digital signage, event participation, and internal event platforms"], ["~36,000", "students, faculty, and staff reached across Healthy Campus Week and Love Your Body Week combined"]],
    outcomes: ["Brand guide handed off so other UREC designers could extend the campaign cleanly."],
    gallery: [
      { at: 0, caption: "All week, lobby screen", shots: [{ src: 'hcw/mock/hcw-week-tv.png', alt: 'Healthy Campus Week all-week schedule, Sep 18 to 22, on a TV display' }] },
      { at: 0, caption: "Half-Day Cycle, lobby screen", shots: [{ src: 'hcw/mock/hcw-wed-tv.png', alt: 'Half-Day Cycle graphic for Wednesday, Sep 20, on a TV display: Keep the wheels turning, 8 AM to 8 PM in the UREC lobby' }] },
      {
        lead: true, at: 0, caption: "Daily Instagram Stories, Monday through Friday",
        shots: [
          { src: 'hcw/mock/hcw-story-1.png', alt: 'Healthy Campus Week Instagram story for Monday, Green Living, on a phone', label: 'Monday' },
          { src: 'hcw/mock/hcw-story-2.png', alt: 'Healthy Campus Week Instagram story for Tuesday, Free Eats, on a phone', label: 'Tuesday' },
          { src: 'hcw/mock/hcw-story-3.png', alt: 'Healthy Campus Week Instagram story for Wednesday, Half-Day Cycle, on a phone', label: 'Wednesday' },
          { src: 'hcw/mock/hcw-story-4.png', alt: 'Healthy Campus Week Instagram story for Thursday, Mindful Living, on a phone', label: 'Thursday' },
          { src: 'hcw/mock/hcw-story-5.png', alt: 'Healthy Campus Week Instagram story for Friday, Green Eats, on a phone', label: 'Friday' },
        ],
      },
      { at: 0, caption: "Web banner", shots: [{ src: 'hcw/05-hcw-week-4-banner-6000x2160.png', alt: 'Healthy Campus Week web banner with the full set of event illustrations' }] },
    ],
  },
  {
    slug: 'good-word',
    name: 'Good Word',
    line: 'Weekly devotionals, steady growth',
    claim: "54 consecutive weeks of turning seminary-level reflections into clear Instagram devotionals.",
    result: 'A dense weekly devotional made easy to read in a feed, 54 weeks running.',
    thumb: 'thumbs/good-word.jpg',
    cover: 'covers/good-word.jpg', // week 54 cut to 3:2 on its title, so it fills the mat as the others do (Part 13)
    alt: 'Three Good Word Instagram posts on phones: The Armor of God, No Greater Love and What God Gives',
    tags: ['brand'],
    facts: ['Art direction', '2025 to 2026', 'Illustrator, Photoshop, Meta Ads', 'Good Word by Will Carpenter'],
    links: [['Live site', 'https://goodword.carrd.co']],
    title: 'Good Word: weekly devotionals | Thomas Kramer',
    description: 'Thomas Kramer designed every slide and post of Good Word, a weekly Instagram devotional, for 54 consecutive weeks. Reach and engagement grew steadily.',
    // The 60-second top (Thomas, 4 December: on every project with the material), built from this page's
    // own words; the lede keeps what the top does not say.
    lede: "I have art directed Good Word since its first post. I also manage Meta Ads and check performance each week.",
    top: { problem: "Seminary-level writing carries real weight, yet dense paragraphs get scrolled past on social media.", call: "A weekly rhythm: Will and I edit each reflection into a slide-by-slide arc, under editorial rules we never break.", tradeoff: "No rigid template, which flattens scripture: imagery and type change with each passage, the rules never do.", result: "54 consecutive weeks of carousels, with steady growth in reach." },
    problem: "Every week, my friend William Carpenter, an M.Div student, writes a deep reflection rooted in scripture. Seminary-level writing carries real weight, yet dense paragraphs get scrolled past on social media. Thinning out the theology to chase likes misses the entire point.",
    impact: "I have art directed Good Word since its first post. For 54 straight weeks, we have shaped Will’s writing into Instagram carousels that readers recognize in their feed before they even see the handle. I also manage Meta Ads and check performance each week. Across nearly a year, the series has fostered steady growth and reach.",
    learned: ["Fifty-four uninterrupted weeks taught me how much steady consistency builds trust. When a knowledgeable writer and firm visual rules meet week after week, the format itself becomes familiar enough for readers to stop and listen."],
    story: [{"h": "Holding the standard every week", "tab": "Process", "p": ["Publishing every single week for over a year burns you out fast without a repeatable system, yet rigid templates flatten scripture. Will and I built a weekly rhythm that leaves room for each passage to breathe.", "Every week we edit the text together into a functional, slide-by-slide arc that reads easily on a phone while keeping Will’s pastoral voice intact. From there, I pick imagery, texture, and type intentionally for the tone and historical setting of the passage, from Revelation’s letters to the churches to a psalm on rest.", "Underneath that variety sit precise editorial rules we never break: plain phrasing, capital letters for divine pronouns (He, His, Him), exact scripture references, and recurring typographic cues that tie all 54 weeks into one body of work. Engagement data from our first year is now steering our next step from still carousels into short-form video."]}],
  },
  {
    slug: 'operationshero',
    name: 'OperationsHERO',
    line: 'Six wings, six features',
    claim: "A four-month brand refresh for school maintenance software, pitched to the company’s CMO.",
    result: 'A new logo and updated brand, with an ad campaign and materials to carry it.',
    thumb: 'thumbs/operationshero.jpg',
    cover: 'operationshero/07-operationshero-logo-suite-2880x1920.png',
    alt: 'The OperationsHERO magazine ad printed as a poster and taped to a painted cinder-block school wall: a brick-built Colosseum under the headline An earthquake has fractured the Colosseum!, with the line Easily schedule repairs with OperationsHero',
    tags: ['brand'],
    facts: ['Brand identity, advertising, packaging', '2024', 'Illustrator, BrickLink Studio, Photoshop', 'Class project, UNC Charlotte'],
    links: [["Jump to pitch deck", "#slide-1"]],
    title: 'OperationsHERO brand refresh | Thomas Kramer',
    description: 'In a class project, Thomas Kramer rebranded OperationsHERO and split the logo’s wings into six sections, one for each product feature.',
    // The 60-second top (Thomas, 4 December: on every project with the material), built from this page's
    // own words; the lede keeps what the top does not say.
    lede: "Over four months at UNC Charlotte, across rounds of critique and revision, I rebuilt the identity from the ground up: logo suite, typography, color, custom icons, patterns, ads, and a client mailer.",
    top: { problem: "Four competing typefaces, mismatched icons and an abstract winged logo that gave no hint of what the company built.", call: "Keep the six wings, one for each product feature, and turn the center into the head of a socket wrench.", tradeoff: "A class project: the color palette is the one piece I would push further.", result: "I pitched the creative brief to OperationsHERO’s Chief Marketing Officer in October 2024." },
    problem: "OperationsHERO builds maintenance software for schools. Founded in the Cary and Raleigh area in the early 1990s and launched under the OperationsHERO name in 2021, its team averages 25 years in the field. Because most sales happen at conventions, through live demos, and by word of mouth, brand upkeep fell behind the product. The website carried four competing typefaces, the icons did not match, and the abstract winged logo gave no hint of what the company built.",
    impact: "Over four months at UNC Charlotte, across rounds of critique and revision, I rebuilt the identity from the ground up: logo suite, typography, color, custom icons, patterns, ads, and a client mailer. In October 2024, I pitched the creative brief directly to OperationsHERO’s Chief Marketing Officer.",
    learned: ["Building a full identity system and pitching it to a real CMO was the best test of my college career. I still stand behind the modular emblem, custom icons, and mailer; with fresh eyes today, the color palette is the one piece I would push further."],
    learnedH: "Looking back",
    story: [{"h": "Respecting the people who keep schools running", "tab": "People", "p": ["OperationsHERO serves school administrators, district officials, and the maintenance technicians who keep classrooms lit, heated, and working every day. First and foremost, the brand needed to respect those technicians. I also wanted the ads to reach students, so kids would notice and appreciate the staff caring for their school buildings behind the scenes."]}, {"h": "The mark: six wings and a socket wrench", "tab": "Brand", "p": ["Looking closely at the old logo, I saw abstract wings and double rings around a slanted H with no real tie to maintenance. One detail stood out: six wing strokes that matched the six core features on their website.", "I kept that recognition and rebuilt every piece with intention and precision. The refreshed wings split cleanly into six sections (work, inventory, planning, events, automation, and energy), with a quiet nod to North Carolina, “First in Flight.” Inside the rings, a hexagon turns the center into the head of a socket wrench and nut, framed by the outer O and slanted H. When space gets tight on an app icon or piece of gear, the wings drop away and the circular O-H mark stands cleanly on its own."]}, {"h": "Type, color, icons, and patterns", "tab": "System", "p": ["I replaced the website’s four mismatched fonts with one family, Acumin Variable, whose width, weight, and slant adjust inside a single typeface. With technicians reading the mobile app in bright light and dim mechanical rooms, I lightened the sky blue (#86BBD8), moved the dark blue to navy (#011627), refined the orange (#FF7F11), and added an off-white (#FFFAED).", "I drew a custom icon set from scratch (studying Apple’s SF Symbols for optical weight), including active states for all six modules plus tools, devices, and subtle hero cues. From those parts, I built three functional patterns for web, print, and packaging: the icon grid, circuit-board traces, and logo hexagons."]}, {"h": "Advertising and convention mailer", "tab": "Campaign", "p": ["B2B maintenance software is hard to picture until you see something break and get fixed. To speak to students and administrators at the same time, I borrowed the beat of early-2000s LEGO commercials: spot the problem, call out “Hey!”, and show the repair. Inside BrickLink Studio, I built ads around the LEGO Colosseum, a landmark known for constant structural upkeep, and tied its care directly to OperationsHERO. Kids spot a brick set; district leaders recognize the daily job of keeping aging buildings standing.", "For convention follow-ups, I designed a branded mailer box lined inside with the icon pattern and a direct invitation to get in touch, holding a custom hard hat stamped with the logo and hexagon field."]}],
    gallery: [
      { at: 1, caption: "The logo suite", shots: [{ src: 'operationshero/07-operationshero-logo-suite-2880x1920.png', alt: 'OperationsHERO logo suite: the winged H mark in navy, light blue and orange, with the wordmark, type and colors' }] },
      { at: 1, caption: "Wings, socket wrench, and O-H construction", shots: [{ src: 'operationshero/07-operationshero-deck-07-components-2880x1620.png', alt: 'OperationsHERO pitch deck, Components: the mark broken into its wings, its socket-wrench head and the O and slanted H' }] },
      {
        at: 3, caption: "The ad pair",
        shots: [
          { src: 'operationshero/07-operationshero-magazine-ad-2588x3338.jpg', alt: 'OperationsHERO magazine ad: a brick-built Colosseum under the headline An earthquake has fractured the Colosseum!, a minifigure soldier calling Hey! and the line Easily schedule repairs with OperationsHero', label: 'Magazine' },
          { src: 'operationshero/07-operationshero-web-ad-2048x2048.jpg', alt: 'OperationsHERO square web ad: The Colosseum fell apart! Quickly order new pieces with OperationsHero, over the brick-built Colosseum and a minifigure calling Hey!', label: 'Web' },
        ],
      },
      { at: 2, caption: "Refreshed icon set", shots: [{ src: 'operationshero/07-operationshero-deck-10-icon-set-2880x1620.png', alt: 'OperationsHERO pitch deck, Refreshed Icon Set: the six core features in outline and active states, with tool icons' }] },
      { at: 2, caption: "System patterns", shots: [{ src: 'operationshero/07-operationshero-deck-08-patterns-2880x1620.png', alt: 'OperationsHERO pitch deck, Patterns: an icon pattern, circuit-board traces and a hexagon grid' }] },
      { at: 3, caption: "Branded mailer and hard hat", shots: [{ src: 'operationshero/07-operationshero-deck-09-packaging-2880x1620.png', alt: 'OperationsHERO pitch deck, Packaging and Gift: an orange and navy mailer box lined with the icon pattern, and an orange hard hat with the logo' }] },
    ],
  },
  {
    slug: 'love-your-body-week',
    name: 'Love Your Body Week',
    line: 'A campus body-positivity campaign',
    claim: "28 print and digital pieces in one look, from a phone story to a 24-by-36 A-frame.",
    result: 'A body-positivity campaign for students in print and on screen, with 110,000 impressions.',
    thumb: 'thumbs/love-your-body-week.jpg',
    cover: 'lybw/08-lybw-digital-sign-1921x1081.png',
    alt: 'Love Your Body Week schedule on a TV display: a cycling class, gentle yoga and a brunch, beside a student portrait',
    tags: ['brand'],
    facts: ['Art direction, campaign design', '2024', 'Illustrator, InDesign, Photoshop', 'University Recreation, UNC Charlotte'],
    title: 'Love Your Body Week: a campus campaign | Thomas Kramer',
    description: 'Love Your Body Week 2024, a campus body-positivity campaign that Thomas Kramer art directed for University Recreation at UNC Charlotte.',
    // The 60-second top (Thomas, 4 December: on every project with the material), built from this page's
    // own words; the lede keeps what the top does not say.
    lede: "A few months after Healthy Campus Week, UNC Charlotte’s Health and Wellbeing Unit, Center for Wellness Promotion, and University Recreation asked me to art direct Love Your Body Week (February 19 to 23, 2024).",
    top: { problem: "One welcoming identity had to stretch from a vertical Instagram Story to a 24-by-36-inch sidewalk A-frame.", call: "A library of reusable vector modules, so all 28 print and digital pieces held one look.", tradeoff: "Print and backlit screens at once: tighter limits on color, inside a real student-rec print budget.", result: "110,000 impressions, and about 36,000 people reached with Healthy Campus Week." },
    problem: "A few months after Healthy Campus Week, UNC Charlotte’s Health and Wellbeing Unit, Center for Wellness Promotion, and University Recreation asked me to art direct Love Your Body Week (February 19 to 23, 2024). This campaign needed its own welcoming identity across both print and screens, stretching from a vertical Instagram Story all the way up to a 24-by-36-inch sidewalk A-frame.",
    impact: "Designing for print and backlit displays at the same time puts tighter limits on color and budget than a digital-only week. I built a library of reusable vector modules so all 28 pieces held one friendly, consistent look wherever a student ran into the campaign.",
    figures: [["28", "print and digital pieces built from one reusable asset library"], ["110,000", "impressions across social media, campus digital signage, event participation, and internal event platforms"], ["~36,000", "combined campus reach with Healthy Campus Week"]],
    story: [{"h": "One system from handbill to sidewalk", "tab": "System", "p": ["Every format had one functional job: help a busy student spot an event and feel comfortable showing up. I built intentional vector parts and tuned a five-color palette to hold up cleanly on lobby monitors and campus print stock alike. Keeping type and spacing locked with repeatable precision kept double-sided handbills, 11-by-17 posters, web banners, Instagram posts, and A-frames unified while staying inside a real student-rec print budget."]}, {"h": "The week on Instagram Stories", "tab": "Social", "p": ["Daily Stories put the schedule right in students’ hands:"], "li": ["Tuesday: A beginner-friendly cycling class with a low barrier to entry.", "Wednesday: Fueling Self-Love, a seminar on healthy body image.", "Thursday: Guided gentle yoga focused on deep stretches and rest.", "Friday: An interactive brunch demo with healthier swaps for sugary morning meals."]}],
    // From Thomas's final exports on the T7 (Freelance/UREC/LYBW_LoveYourBodyWeek), round 9.
    gallery: [
      { at: 0, caption: "Lobby screen", shots: [{ src: 'lybw/mock/lybw-sign.png', alt: 'Love Your Body Week schedule on a TV display: a cycling class, Fueling Self Love, gentle yoga and a brunch, February 20 to 23, beside a student portrait' }] },
      {
        at: 1, caption: "Instagram Stories, Tuesday to Friday",
        shots: [
          { src: 'lybw/mock/lybw-story-1.png', alt: 'Love Your Body Week story for the cycling class, a student on a spin bike, on a phone', label: 'Tuesday' },
          { src: 'lybw/mock/lybw-story-2.png', alt: 'Love Your Body Week story for Fueling Self-Love, a student in sunglasses, on a phone', label: 'Wednesday' },
          { src: 'lybw/mock/lybw-story-3.png', alt: 'Love Your Body Week story for gentle yoga, a student in a stretch, on a phone', label: 'Thursday' },
          { src: 'lybw/mock/lybw-story-4.png', alt: 'Love Your Body Week story for the Friday brunch, a student holding flowers, on a phone', label: 'Friday' },
        ],
      },
      {
        at: 0, caption: "Print suite",
        shots: [
          { src: 'lybw/08-lybw-print-aframe-1601x2400.png', alt: 'Love Your Body Week 24 by 36 inch A-frame sign with the week’s schedule', label: 'A-frame' },
          { src: 'lybw/08-lybw-print-11x17-1553x2400.png', alt: 'Love Your Body Week 11 by 17 inch poster with the week’s schedule', label: '11 x 17' },
          { src: 'lybw/08-lybw-print-handbill-front-1855x2400.png', alt: 'Love Your Body Week handbill front: the four events with their times and places', label: 'Handbill' },
          { src: 'lybw/08-lybw-print-handbill-back-1855x2400.png', alt: 'Love Your Body Week handbill back: a QR code over the gradient', label: 'Back' },
        ],
      },
      {
        at: 0, caption: "Instagram feed posts",
        shots: [
          { src: 'lybw/08-lybw-post-1-1081x1081.png', alt: 'Love Your Body Week square post: Spin', label: 'Spin' },
          { src: 'lybw/08-lybw-post-2-1081x1081.png', alt: 'Love Your Body Week square post: Fuel', label: 'Fuel' },
          { src: 'lybw/08-lybw-post-3-1081x1081.png', alt: 'Love Your Body Week square post: Relax', label: 'Relax' },
          { src: 'lybw/08-lybw-post-4-1081x1081.png', alt: 'Love Your Body Week square post for the Friday brunch', label: 'Brunch' },
        ],
      },
      { at: 0, caption: "Web banner", shots: [{ src: 'lybw/08-lybw-web-banner-3001x1001.png', alt: 'Love Your Body Week web banner: the LYBW wordmark and a student portrait over the gradient' }] },
    ],
  },
  {
    slug: 'lumen',
    name: 'Lumen',
    line: 'Home energy app prototype',
    claim: "Turning monthly kilowatt-hours into room-by-room habits and realistic savings goals.",
    result: 'A home energy app that makes power use and its carbon cost easy to read.',
    thumb: 'thumbs/lumen.jpg',
    alt: 'Three Lumen app screens on phones: a home energy summary by room, a Learn article and a living room usage chart',
    tags: ['product'],
    facts: ['Product design, UX and UI (team project)', '2024', 'Figma', 'Class project, UNC Charlotte'],
    title: 'Lumen: home energy app prototype | Thomas Kramer',
    description: 'Lumen is a home energy app from a team class project. Thomas Kramer designed its onboarding and feature set.',
    lede: "Our team designed Lumen, a home energy app concept that connects smart meters, appliances, and household devices so residents can see power use room by room. I designed the onboarding flow and core feature set across four sections (House, Reminders, Goals, and Learn), tested the Figma prototype with client stakeholders and outside users, and refined the screens from their notes. Our team delivered the prototype alongside a report on personas, journeys, architecture, and branding. It is a team class prototype in Figma.",
    prototypes: [['App', 'https://www.figma.com/proto/JdXgG3DfY6zipNEJJsJNVM/Lumen?node-id=92-723&viewport=188%2C429%2C0.07&t=4WGxQXTx9BrJfotm-1&scaling=scale-down&content-scaling=fixed&starting-point-node-id=92%3A723&page-id=0%3A1']],
    problem: "Most people only think about home energy once a month, when a utility bill lands with a kilowatt-hour total that has no obvious tie to daily life. In research for a UNC Charlotte team project, our group found that average U.S. household energy use rises 3% each year even as carbon emissions fall 4%, largely because everyday usage stays hidden inside one lump bill.",
    impact: "Our team designed Lumen, a home energy app concept that connects smart meters, appliances, and household devices so residents can see power use room by room. I designed the onboarding flow and core feature set across four sections (House, Reminders, Goals, and Learn), tested the Figma prototype with client stakeholders and outside users, and refined the screens from their notes. Our team delivered the prototype alongside a report on personas, journeys, architecture, and branding. It is a team class prototype in Figma.",
    story: [{"h": "Helpful habits without the lecture", "tab": "Process", "p": ["Energy apps often slip into engineering jargon or guilt. Early user testing showed that long device onboarding made people lose patience before they ever saw useful data, so I cut home setup down to a quick, functional flow.", "Inside the app, every section encourages small, intentional habits. House maps electricity to real spaces like the living room and lets you set simple smart routines, such as automatically shutting off a Christmas tree at night. Reminders sends light nudges when lights or electronics stay on longer than planned. Goals places a precise target beside last month’s baseline (in the prototype, cutting a $210 bill by 20% over three months to $168, and usage from 842 kWh to 498 kWh), backed by daily charts and a comparison against an average home. Right beneath the goal sits a direct link, How can I do this?, that opens Learn for practical tips and local city or state green energy news."]}],
    gallery: [
      {
        at: 0, caption: "Setup, from the splash screen to the home summary",
        shots: [
          { src: 'lumen/mock/l-01-splash.png', alt: 'Lumen splash screen: a hanging light bulb over the name Lumen and a Setup Your Home button, on a phone', label: 'Splash' },
          { src: 'lumen/mock/l-04-house-set-up.png', alt: 'Lumen home setup screen counting the items added in each room, on a phone', label: 'Home setup' },
          { src: 'lumen/mock/l-09-home-3.png', alt: 'Lumen home summary with energy use for each room, 600 kWh in all, on sample data, on a phone', label: 'Home summary' },
        ],
      },
      {
        at: 0, caption: "In the app: a room view, goals, and Learn",
        shots: [
          { src: 'lumen/mock/l-06-living-room.png', alt: 'Lumen living room screen: 300 kWh and 134 lbs of CO2, split across a TV, a fan, the outlets and a light, with a chart 3% below last month, on sample data, on a phone', label: 'Living room' },
          { src: 'lumen/mock/l-08-goals.png', alt: 'Lumen Goals screen: a goal to cut the energy bill by 20% over three months, $210 now against a $168 goal and 842 kWh against 498 kWh, on sample data, on a phone', label: 'Goals' },
          { src: 'lumen/mock/l-10-learn.png', alt: 'Lumen Learn screen with an article card from the Environmental Protection Agency, on a phone', label: 'Learn' },
          { src: 'lumen/mock/l-11-article.png', alt: 'Lumen Learn article from the Environmental Protection Agency: 10 Steps to Reduce Your Carbon Footprint at Home, on a phone', label: 'Article' },
        ],
      },
    ],
  },
  {
    slug: 'the-flavor-scroll',
    name: 'The Flavor Scroll',
    line: 'Thesis brand for restaurants',
    claim: "Three products and a public exhibition to help Charlotte’s lesser-known Asian-owned restaurants be found.",
    result: 'A brand that helps Asian-owned restaurants in Charlotte reach younger diners.',
    thumb: 'thumbs/the-flavor-scroll.jpg',
    cover: 'covers/the-flavor-scroll.jpg',
    alt: 'The Flavor Scroll site in a browser: the headline Discover Vibrant Flavors Across Charlotte, restaurant cards and a map',
    tags: ['brand', 'product'],
    facts: ['Brand identity, product design, creative direction', '2025', 'Figma, Illustrator', 'BFA thesis, UNC Charlotte'],
    title: 'The Flavor Scroll: a thesis brand | Thomas Kramer',
    description: 'The Flavor Scroll is Thomas Kramer’s BFA thesis: a brand that helps Asian-owned restaurants reach younger diners.',
    // The 60-second top (Thomas, 4 December: on every project with the material), built from this page's
    // own words; the lede keeps what the top does not say.
    lede: "For my BFA thesis at UNC Charlotte, I designed The Flavor Scroll after interviews with Charlotte restaurant owners.",
    top: { problem: "Many family-run Asian kitchens in Charlotte barely show up online, and paid ads feel like a gamble on tight margins.", call: "Help lesser-known Asian-owned restaurants reach younger diners without turning owners into full-time marketers.", tradeoff: "Story-first rewards in place of ad spend: owners earn window stickers, site features and printed scrolls.", result: "A discovery website, a rewards program and a neighborhood poster series, shown at a public exhibition." },
    prototypes: [['Website', 'https://www.figma.com/proto/fooQTGSFLK1RXjl4t9X7Ib/The-Flavor-Scroll?node-id=3-123&viewport=-1449%2C396%2C0.42&t=ReyRJ7ZYeLJ1E878-1&scaling=scale-down&content-scaling=fixed&starting-point-node-id=30%3A237&page-id=0%3A1']],
    problem: "Asian residents make up about 7% of Charlotte’s population, yet Asian restaurants make up nearly 35% of the city’s restaurants. Many are family-run kitchens carrying recipes passed down for generations, and many barely show up online. When tight margins support your staff and family, paying for unpredictable digital ads feels like a gamble. Owners lean on word of mouth and walk-ins, while younger diners scrolling their phones drive right past them.",
    impact: "For my BFA thesis at UNC Charlotte, I designed The Flavor Scroll: a discovery website, a story-first rewards program, and a neighborhood poster series, shown together at a public exhibition.",
    story: [{"h": "The interview that changed the thesis", "tab": "Research", "p": ["In spring 2025 design research, I weighed three Charlotte topics: getting around the city with a physical disability, Asian restaurants after COVID-19, and young couples worried about the cost of starting a family. I chose the restaurants, studying local coverage, the CLT Asian Eats Facebook group, and Charlotte’s Open for Business program.", "Heading into fall interviews, I expected pandemic recovery to be the main issue. Then I sat down with Raymond Lau, who opened Open Rice six years ago after 20+ years in the restaurant trade. He told me food prices and staffing were slowly settling down, though running an independent kitchen still felt like “having another family to care for, 24/7, 365.” What really stuck with me was how he talked about perception and discovery:", "> “Chinese food is always considered as a cheap and fast food in United States. I wanted to show my community that it can be more than just cheap fast food... Our best marketing has always been word-of-mouth, but younger diners rarely hear about us unless they see us on their phone.”", "Yelp ads no longer paid off the way they once did, and talking with other busy owners (including Chokh Di Noodle House) showed how little spare time small restaurateurs have to run marketing campaigns. Being seen, not recovering from 2020, was the real gap. I narrowed the thesis around helping lesser-known Asian-owned restaurants reach younger diners without turning owners into full-time marketers."]}, {"h": "A brand built with respect", "tab": "Brand", "p": ["Early in my notes, I ruled out stereotypical “chopstick” display fonts. The identity needed to feel current and honest while honoring the warmth and signage of these neighborhoods. I paired Sinerva (rooted in Indonesian letterforms) for the logotype with Sukhumvit Set (a clean sans-serif with subtle Thai curves) for text, set against China red, warm yellow, and matcha green. Every food photo came from real diners and was edited to bring out the color of each dish."]}, {"h": "Three products built to work together", "tab": "Process", "p": ["My earliest physical idea was a one-off printed newspaper telling owner stories. Faculty and peer critiques pushed that idea toward something worth keeping: printed scrolls inspired by traditional Asian scroll art."], "li": ["Discovery website: A functional directory with map and grid views, filters, and restaurant pages covering location, photos, menus, and family stories. Undecided diners can tap a blind-box Feeling Lucky envelope to pick an overlooked spot at random.", "Story-first rewards: Diners earn discounts for trying new kitchens, while owners earn window stickers, site features, and printed scrolls that tell their story in full, an intentional alternative to impersonal ad spend.", "Neighborhood posters and area guides: Print posters for whole Charlotte corridors and individual dishes, built on a repeatable grid with careful precision so every piece reads as part of one citywide series."]}],
    // The website from Thomas's 1440 Figma exports on a MacBook (round 9; the prototype embed overlapped cards and map), then print.
    gallery: [
      { at: 2, caption: 'Home', shots: [{ src: 'the-flavor-scroll/mock/tfs-01-home.png', alt: 'The Flavor Scroll home page on a laptop: Discover Vibrant Flavors Across Charlotte, a Feeling Lucky button, restaurant cards and a map' }] },
      { lead: true, at: 2, caption: "Interactive restaurant discovery map", shots: [{ src: 'the-flavor-scroll/mock/tfs-02-map.png', alt: 'The Flavor Scroll restaurant cards beside a Charlotte map, on a laptop' }] },
      { at: 2, caption: 'Restaurant page', shots: [{ src: 'the-flavor-scroll/mock/tfs-03-restaurant.png', alt: 'The Flavor Scroll page for KPOT Korean BBQ and Hot Pot in Matthews, with Menu, Gallery and Map tabs and its story, on a laptop' }] },
      { at: 2, caption: "Feeling Lucky envelope", shots: [{ src: 'the-flavor-scroll/mock/tfs-04-feeling-lucky.png', alt: 'The Flavor Scroll Feeling Lucky page: a red envelope to open for a random restaurant, on a laptop' }] },
      { at: 2, caption: 'Owner dashboard', shots: [{ src: 'the-flavor-scroll/mock/tfs-05-owner-dashboard.png', alt: 'The Flavor Scroll owner dashboard for Open Rice on a laptop: a week of views and diners, rewards progress and ratings' }] },
      { at: 2, caption: 'Visits and loyalty', shots: [{ src: 'the-flavor-scroll/mock/tfs-06-visits.png', alt: 'The Flavor Scroll visits page on a laptop: restaurants with visit counts and rewards, above a loyalty bar' }] },
      { at: 2, caption: 'Posters', shots: [{ src: 'the-flavor-scroll/05-posters.png', alt: 'Three Flavor Scroll posters: Discover Eastern Flavors Through Charlotte, Support Local and Eat Local' }] },
      { at: 2, caption: 'Area guides', shots: [{ src: 'the-flavor-scroll/06-area-guides.png', alt: 'Flavor Scroll print guides: Best Spots in Matthews, Best Spots in Pineville and a feature on Chokh Di Noodle House' }] },
    ],
  },
]

export const PROJECTS = ALL.filter((p) => !UNPUBLISHED.includes(p.slug))
export const BY: Record<string, Project> = Object.fromEntries(PROJECTS.map((p) => [p.slug, p]))

// The four flagships, in order (staff teardown, 3 December): Home's cover. The fourth is a study
// (src/data/studies). Each proof line is a figure already on its page, in its own words or near them. Grace One leads (Thomas, after the demo, 3 December). /work features only the first
// two (WORK.featured below, Thomas, 4 December); Nydex and the Robinhood study go to their kinds.
export const FLAGSHIPS: [slug: string, proof: string][] = [
  ['grace-one-church', 'About 3 pages a visit'], // 2.9 across 275 visits, Framer Analytics, 6 Nov to 5 Dec 2026 (the case's first figure)
  ['underline', '61 to 0 blocking errors'], // Home's cover only (QA, 4 December: in Geist Mono the full line took three lines on a 184 px card); the case page keeps "in the same 12 briefs"
  ['nydex', '439 tests on every push'],
  ['robinhood-live-activities', 'Runs live on real market data'], // the result's own words, cut to one line so its proof starts with the others (taste review, 4 December)
]
// Every published page, by kind, as /work's sections list it (Thomas, 4 December: "more dynamic sections
// for the different works"; then "change featured to only grace one and underline, move other 2 to
// respective areas"). Each page sits in one section only; a section's own layout lives in work.astro.
// /work fails the build if a published page is in no list.
export const WORK = {
  featured: ['grace-one-church', 'underline'],
  product: ['nydex', 'praxis', 'the-flavor-scroll'],
  brand: ['healthy-campus-week', 'love-your-body-week', 'good-word', 'operationshero'],
  studies: ['robinhood-live-activities', 'uber-widgets', 'megapack-sales-deck'],
  websites: ['farhold', 'advent'],
}
// A page's number on its crumb is its place on /work, each section in turn: one order for projects,
// studies and websites, so no two pages share a number (QA, 3 December: each kind counted its own).
export const ORDER = Object.values(WORK).flat()
export const num = (slug: string) => String(ORDER.indexOf(slug) + 1).padStart(2, '0')

// Grace One's pages, as the home section shows them: four first screens at a laptop's 1440 x 900,
// captured from the live site on 1 November (Thomas: a laptop ratio, and fewer of them), each in Apple's
// MacBook bezel since 6 November (src/assets/grace-one/mock, made by redesign-v3/lab/ps/frame.jsx).
export const GRACE_PAGES: [file: string, label: string][] = [
  ['home', 'Home'], ['worship', 'Worship'], ['go-kids', 'GO Kids'], ['bylaws', 'Bylaws'],
]

export const NYDEX_PANELS: [file: string, label: string][] = [
  ['01-nydex-layer-1-scanner-3x-1602x579.png', 'Scanner'],
  ['01-nydex-layer-2-backtest-3x-1602x624.png', 'Backtest'],
  ['01-nydex-layer-3-execute-positions-3x-1602x678.png', 'Execute'],
  ['01-nydex-layer-4-tax-estimate-3x-1602x684.png', 'Tax estimate'],
]

// The all-week poster in the four shapes it was made in (07 5.1; 10-copy 1.2).
export const HCW_SHAPES: [file: string, label: string, alt: string][] = [
  ['05-hcw-week-1-tv-16x9-3840x2160.png', 'TV 16:9', 'Healthy Campus Week all-week schedule, Sep 18 to 22, as a TV screen'],
  ['05-hcw-week-2-board-4x3-2880x2160.png', 'Board 4:3', 'Healthy Campus Week all-week schedule, Sep 18 to 22, as a 4:3 board'],
  ['05-hcw-week-3-square-2160x2160.png', 'Square post', 'Healthy Campus Week all-week schedule, Sep 18 to 22, as a square post'],
  ['05-hcw-week-4-banner-6000x2160.png', 'Banner', 'Healthy Campus Week all-week schedule, Sep 18 to 22, as a web banner'],
]
