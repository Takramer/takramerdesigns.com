import type { Study } from '../studies'

// Robinhood Live Activities (spec 5). Films and stills come from the concept's own build
// (takramerdesigns-files: robinhood/dist/media); the showcase loop is transcoded small from x-post/post-1-video.
const D = 'studies/robinhood'
const LIVE = 'https://rh-live-activities.takramer.workers.dev'

export default {
  slug: 'robinhood-live-activities',
  order: 1,
  name: 'Robinhood Live\u00a0Activities',
  line: 'Live Activities and widgets for the Lock\u00a0Screen',
  tag: 'Concept, 2026',
  count: '6 films, 19 stills',
  medium: 'Films and stills',
  facts: ['Product\u00a0design, motion, front-end\u00a0build', '2026', 'HTML, CSS, JavaScript, Cloudflare, Claude\u00a0Code', 'Concept, not\u00a0affiliated with\u00a0Robinhood'],
  // Home's cover (staff teardown, 3 December): the full name runs past a small card's one line, so the
  // card says what it is in its name; the caption is this study's own line, split in two.
  // Its picture is the Live Activities board cropped to the four in the first two columns (Part 11).
  home: { name: 'Robinhood concept', hero: ['Live Activities and widgets', 'for the Lock\u00a0Screen'], pic: 'studies/robinhood/home.jpg' },
  // The card plays the page's lead film, the seamless reel (Thomas, 8 December: "the seamless feature video not the
  // individual sheets"), cut to 3:2 at card size; its loop starts at 6.5 s, on the open orders, so the poster (its first
  // frame) reads clearly and the loop stays seamless.
  card: { pic: `${D}/films/showcase-card.jpg`, video: '/clips/rh-showcase-card.mp4' },
  title: 'Robinhood Live Activities: a concept | Thomas Kramer',
  description: 'A concept by Thomas Kramer: Robinhood Live Activities and Home\u00a0Screen widgets in every size, on real market data. Not affiliated with Robinhood.',
  // Staff teardown (3 December): the why and the result moved into the top. After the demo, the moments that
  // sent him to his phone come back; the cost of opening the app and the replayed data stay in the top.
  lede: 'I use Robinhood every day, and I kept unlocking my phone whenever a limit order sat open, an option entered its last hour, or earnings came out.\n\nI designed and coded an unofficial concept that brings Live\u00a0Activities and Home\u00a0Screen widgets in every iOS size to Robinhood. It has no affiliation with\u00a0Robinhood.',
  top: {
    problem: 'Opening the full app to check a single price pulls you out of whatever is in front of\u00a0you.',
    call: 'Hold one reading order from the full Lock\u00a0Screen card down to the smallest Dynamic\u00a0Island\u00a0pill.',
    tradeoff: 'Only eight time-bound moments earn a Live\u00a0Activity; quieter check-ins go to Home\u00a0Screen\u00a0widgets.',
    result: 'Every surface runs in the browser and replays the real market data of November\u00a017,\u00a02026.',
  },
  links: [['Live site', LIVE]],
  live: LIVE,
  cover: `${D}/films/showcase-16x9.jpg`,
  preview: [
    { src: `${D}/films/showcase-16x9.jpg`, alt: 'Dozens of black Robinhood Live Activity and widget cards in tilted columns on a dark stage: a TSLA price alert, an NVDA earnings beat, a Bitcoin chart at $63,754.76, open orders and a Knicks at Raptors prediction market' },
    { src: `${D}/stills/overview.jpg`, alt: '' },
    { src: `${D}/stills/w-set.jpg`, alt: '' },
    { src: `${D}/films/stocks.jpg`, alt: '' },
    { src: `${D}/stills/tsla.jpg`, alt: '' },
    { src: `${D}/stills/w-modes.jpg`, alt: '' },
  ],
  blocks: [
    {
      kind: 'films', id: 'rh-reel',
      plates: [{ caption: 'Every Live Activity and widget, in one continuous\u00a0loop', shots: [{ src: `${D}/films/showcase.png`, video: '/clips/rh-showcase.mp4', film: true, alt: 'A 12 second silent film: black Live Activity and widget cards in tilted columns drift past each other on a dark stage while each one runs on its own clock, prices tick, charts draw, an order fills and a game score changes' }] }],
    },
    {
      // Copy v4 (24 November): a text section between the reel and the films, with no plates of its own.
      kind: 'films', id: 'rh-space', h: 'Tight space, clear hierarchy', tab: 'Idea', plates: [],
      // Its second paragraph's eight moments and one reading order are the top's call and trade-off; what the top
      // leaves out, the surfaces past the phone, came back after the demo (3 December).
      p: 'Lock\u00a0Screen surfaces leave no margin for noise. Pack a Dynamic\u00a0Island too tightly and it blurs; strip away too much context and you still have to open the app, which defeats the whole function of a glanceable update.\n\nI carried the same reading order cleanly onto StandBy, Apple\u00a0Watch, CarPlay, and the Mac menu\u00a0bar.',
    },
    {
      // The films run in the order of their own counters (01 to 05); with five, the first leads full width and the rest pair.
      kind: 'films', id: 'rh-live', h: 'Live Activities', tab: 'Live Activities', pair: true,
      p: 'Five trading moments (a price alert, the 24 Hour Market overnight session, earnings, an option’s final hour, and a limit order moving from working to filled) plus three prediction markets: crypto, a live game, and a Fed\u00a0decision.',
      plates: [
        { caption: 'One activity in every\u00a0shape', shots: [{ src: `${D}/films/anatomy.jpg`, video: '/clips/rh-anatomy.mp4', film: true, alt: 'A 12 second silent film of one TSLA price alert stepping through its shapes beside a Home Screen: the Lock Screen card, the compact island, the alerting update as TSLA crosses $379.50 with a Trade button, the minimal island and the expanded view' }] },
        { caption: 'During the day: a price alert, an option, a limit\u00a0order', shots: [{ src: `${D}/films/stocks.jpg`, video: '/clips/rh-stocks.mp4', film: true, alt: 'A 12 second silent film of three Lock Screens on Tue Nov 17: a TSLA alert line at $379.50 at 2:12, a same-day SPY $730 call up $36.14 at 3:13 and an NVDA limit buy closing in on $150.75 at 10:51' }] },
        { caption: 'Prediction markets: crypto, a live game, a Fed\u00a0decision', shots: [{ src: `${D}/films/markets.jpg`, video: '/clips/rh-markets.mp4', film: true, alt: 'A 12 second silent film of three Lock Screens: a 15 minute Bitcoin market at Yes 49¢ before its 9:00 PM close, the Knicks at Raptors game with the contract price and a Sell button, and the Fed decision odds counting down to 2:00 PM ET' }] },
        { caption: 'Beyond the phone: StandBy, Apple\u00a0Watch, CarPlay and the Mac menu\u00a0bar', shots: [{ src: `${D}/films/beyond.jpg`, video: '/clips/rh-beyond.mp4', film: true, alt: 'A 12 second silent film of the activities away from the phone: the Knicks at Raptors game on StandBy, a Bitcoin market at 43¢ on an Apple Watch, the score on a CarPlay dashboard card and a TSLA alert opening from the Mac menu bar' }] },
        { caption: 'A limit order, from working to\u00a0filled', shots: [{ src: `${D}/films/orders.jpg`, video: '/clips/rh-orders.mp4', film: true, alt: 'A 12 second silent film of an NVDA limit buy in the Dynamic Island: the compact view counts down the dollars left to the limit, then the order turns to Filled at 10 shares for $150.75 and the activity ends' }] },
      ],
    },
    {
      kind: 'deck', id: 'la', title: 'Live Activities stills',
      slides: [
        { src: `${D}/stills/overview.jpg`, label: 'Moments worth a Live Activity', alt: 'Moments worth a Live Activity: eight Lock Screen cards, Ticker with TSLA at $379.56 and its alert hit, 24 Hour Market at $381.81, NVDA Q3 earnings beating at $2.68, a SPY option up $36.14, a Bitcoin market at Yes 57¢, a Knicks at Raptors game, the Fed rate decision at 91¢ for a hike and a filled NVDA limit order' },
        { src: `${D}/stills/anatomy.jpg`, label: 'One activity, every shape', alt: 'One activity, every shape: the TSLA alert as a compact island reading 379.56, a minimal island beside a Bitcoin one, the expanded view with a Trade button and the Lock Screen card, beside a Home Screen with the island at the top' },
        { src: `${D}/stills/tsla.jpg`, label: 'Ticker', alt: 'Ticker: one stock with a price alert on its chart, TSLA at $379.56, down $0.18, with Alert hit at $379.50, in its Lock Screen, expanded, compact and minimal shapes and on a Lock Screen at 2:12' },
        { src: `${D}/stills/overnight.jpg`, label: '24 Hour Market', alt: '24 Hour Market: TSLA after the close at $381.81, up $1.70 or 0.45%, overnight until 4:00 AM ET, with a moon in the compact and minimal islands and the card on a Lock Screen at 8:55' },
        { src: `${D}/stills/earnings.jpg`, label: 'Earnings', alt: 'Earnings: NVDA Q3 reported at 4:20 PM, EPS $2.68 against an estimate of $2.47, a Beat badge and up 1.77% after hours, in every shape and on a Lock Screen at 4:20' },
        { src: `${D}/stills/odte.jpg`, label: 'Option expiry', alt: 'Option expiry: a same-day SPY $730 call, three contracts, up $36.14 today with 46:36 left, a bar from SPY at 729.34 to the 730.48 breakeven, and the card on a Lock Screen at 3:13' },
        { src: `${D}/stills/order.jpg`, label: 'Limit order', alt: 'Limit order: an NVDA limit buy of 10 shares at $150.75, $1,507.50 in all, marked Filled, with NVDA at $150.58, in every shape and on a Lock Screen at 10:51' },
        { src: `${D}/stills/btc.jpg`, label: 'Crypto market', alt: 'Crypto market: will Bitcoin close the 8:45 to 9:00 PM window at $64,364.57 or above, Yes at 57¢ and No at 43¢ with 5:30 left, 120 Yes paying $120.00, and the card on a Lock Screen at 8:55' },
        { src: `${D}/stills/game.jpg`, label: 'Live game', alt: 'Live game: the Knicks lead the Raptors 71 to 70 in the third quarter at 3:53, NYK wins Yes at 54¢, 50 Yes now worth $27.17 with a Sell button, and the card on a Lock Screen at 9:04' },
        { src: `${D}/stills/fed.jpg`, label: 'Economic event', alt: 'Economic event: the Fed rate decision at 2:00 PM ET, Hike 25 bps at 91¢, Hold and Hike 50+ at 5¢ each, 50 Yes on Hike paying $50.00, and the card on a Lock Screen on Wed Dec 9 at 1:58' },
      ],
    },
    {
      kind: 'deck', id: 'widgets', h: 'Widgets', tab: 'Widgets', title: 'Widget stills',
      p: 'For quieter check-ins during the day, I designed small, medium, and large Home\u00a0Screen widgets for the economic calendar, chart-first stocks, a watchlist, and crypto. Buttons act directly on the widget so the app stays closed and you can get right back to your day. Every widget is also tuned to stay readable in iOS tinted and clear\u00a0modes.',
      // ponytail: the spec paired these two labels the other way; each label here is its still's own headline.
      slides: [
        { src: `${D}/stills/w-new.jpg`, label: 'Widgets for the whole day', alt: 'Widgets for the whole day: a large economic calendar for the next four weeks, medium watchlist, crypto and orders widgets, a large stocks widget with TSLA, NVDA, AAPL and SPY, and a lime market hours widget showing stocks open, closing in 1:48:00' },
        { src: `${D}/stills/w-set.jpg`, label: 'Widgets that know what is next', alt: 'Widgets that know what is next: a lime Session widget reading Open, a recurring $50 SPY buy on Mon, Nov 23 with Skip this one, NVDA earnings today after the close, a portfolio at $3,466.04, Kalshi predictions and a Lock Screen widget' },
        { src: `${D}/stills/w-day.jpg`, label: 'The same square, all day long', alt: 'The same square, all day long: the Stocks session widget at 7:12 AM pre-market, 2:12 PM open, 4:20 PM after hours and 9:04 PM overnight, each with its countdown, then a Lock Screen widget and the widget in red on StandBy at night' },
        { src: `${D}/stills/w-modes.jpg`, label: 'Tinted and clear', alt: 'Still Robinhood with the color taken away: the same four widgets in full colour, tinted and clear modes, the session, the recurring SPY buy and NVDA earnings, each still readable' },
        { src: `${D}/stills/w-tap.jpg`, label: 'Tap, then back to your day', alt: 'Tap, then back to your day: Skip this one on the recurring SPY buy goes from tap to waiting to done, now Mon, Nov 30 with Undo skip; an earnings bell turns on, and a predictions widget switches from Open to This week, beside a Home Screen' },
        { src: `${D}/stills/w-calendar.jpg`, label: 'The economic calendar', alt: 'The economic calendar: a medium widget of the big ones, the jobs report on Dec 4, the Fed decision on Dec 9 and CPI on Dec 10 with their odds, a small widget for FOMC minutes and a large widget for the next four weeks, on a Home Screen' },
        { src: `${D}/stills/w-stocks.jpg`, label: 'Price action, chart first', alt: 'Price action, chart first: stocks widgets at 2:12 PM, TSLA $379.27, NVDA $154.12, AAPL $350.44 and SPY $731.49, each down on the day with its chart, in medium, small and large sizes and on a Home Screen' },
        { src: `${D}/stills/w-watchlist.jpg`, label: 'Your watchlist at a glance', alt: 'Your watchlist at a glance: watchlist widgets by price and by percent change, TSLA down 0.12%, NVDA down 1.29%, AAPL down 0.66%, and a large one of seven items down to BTC and ETH, on a Home Screen' },
        { src: `${D}/stills/w-crypto.jpg`, label: 'Crypto never closes', alt: 'Crypto never closes: Bitcoin at $63,754.76, Ethereum at $1,790.42 and Solana at $72.58 over the last 24 hours in medium, small and large widgets, with a recurring $10 buy, a Bitcoin prediction and a Solana price alert' },
      ],
    },
  ],
} satisfies Study
