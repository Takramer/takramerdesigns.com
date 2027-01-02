import { statSync } from 'node:fs'

// Site-wide facts and copy. Copy comes from redesign-v3/synthesis/10-copy-v3.md; where it and
// questions/answers.md disagree, the answers win (10-copy, opening notes).

export const SITE = 'https://www.takramerdesigns.com'
export const EMAIL = 'takramerdesigns@gmail.com'
export const MAILTO = `mailto:${EMAIL}?subject=${encodeURIComponent('Hello from takramerdesigns.com')}`
// Two resumes (Thomas, 21 December), offered by components/Resume.astro. Product first: the roles he targets most.
export const RESUMES: [string, string][] = [
  ['Product design', '/Thomas-Kramer-Product-Designer-Resume.pdf'],
  ['Brand design', '/Thomas-Kramer-Brand-Designer-Resume.pdf'],
]
// The full PDF portfolio (takd/pdf-portfolio). Offered on About and Contact only (Thomas, 19 November).
export const PORTFOLIO_PDF = '/Thomas-Kramer-Portfolio-2026.pdf'
// Its size for the download link's label, read from the file at build, so a rebuilt PDF never carries
// an old figure (4 December: 10 MB became 12.5). The build runs from the project root.
export const PORTFOLIO_MB = `${(statSync(`${process.cwd()}/public${PORTFOLIO_PDF}`).size / 1e6).toFixed(1)} MB`

// Top bar, in this order (07 5.8). No resume page (Thomas, 1 November): the PDF is on About. Three
// links and no dropdown (staff teardown, 3 December): Work is one page now, and One-offs and Logos hang
// off it. ponytail: Bar.astro still draws a sheet for an entry given a third item; none has one.
export const NAV: [string, string, [string, string][]?][] = [
  ['Work', '/work'],
  ['About', '/about'],
  ['Contact', '/contact'],
]

// The footer's Explore column.
export const PAGES: [string, string][] = [
  ['Work', '/work'],
  ['Sites', '/websites'],
  ['One-offs', '/one-offs'],
  ['Logos', '/logos'],
  ['Tools', '/tools'], // Thomas, 17 December: the footer is the one link to /tools outside Home and Work
  ['About', '/about'],
]

// Linked only from the footer's last line (Thomas, 2 November). The live site's URLs; its privacy page
// folds into the Terms of Service (Thomas, 3 November).
export const LEGAL: [string, string][] = [
  ['Terms of Service', '/terms-of-service'],
  ['Style guide', '/style'],
]

// Name, address and the handle /contact shows beside it.
export const SOCIAL: [string, string, string][] = [
  ['LinkedIn', 'https://www.linkedin.com/in/thomasakramer/', 'in/thomasakramer'],
  ['Instagram', 'https://www.instagram.com/takramerdesigns/', '@takramerdesigns'],
  ['X', 'https://x.com/takramerdesigns', '@takramerdesigns'],
  ['GitHub', 'https://github.com/Takramer', 'Takramer'],
]

// Experience, as on the resume (10-copy 3.4).
export const EXPERIENCE = [
  {
    where: 'TAKramer Designs',
    title: 'Brand and Product Designer (Freelance)',
    dates: 'Jan 2021 to present',
    line: 'Brand identities, logo systems, apparel launches, and guidelines for 5+ clients across 50+ print and digital pieces.',
  },
  {
    where: 'University Recreation, UNC Charlotte',
    title: 'Graphic Designer',
    dates: 'Aug 2023 to May 2024',
    line: 'Visual direction for two week-long campus campaigns that reached about 36,000 people and 250,000 impressions, plus updates across a 50+ page Drupal site.',
  },
  {
    where: 'M28 Charlotte Campus Ministry',
    title: 'Graphic Designer',
    dates: 'Sep 2021 to May 2023',
    line: 'Infographics, campaigns, and event ads that drew 80,000+ impressions each semester.',
  },
]

// Laid out as EXPERIENCE is, so each entry reads the same way on About: what and where, the dates on
// their own line under it, then the detail (Thomas, 7 November).
export const EDUCATION: { title: string; where: string; dates: string; line?: string }[] = [
  {
    where: 'UNC Charlotte',
    title: 'BFA, Graphic Design',
    dates: 'Aug 2021 to Dec 2025',
    line: 'Dean’s List, 5 semesters.',
  },
  {
    where: 'Anthropic',
    title: 'Claude Academy Certificates',
    dates: 'Mar 2026 to May 2026',
    line: 'Eight courses completed when the program was called Anthropic Academy: Claude 101, Claude Code 101, Claude Code in Action, AI Fluency, Model Context Protocol, agent skills, subagents, and Claude Cowork.',
  },
]

// A recruiter's screening answers, shown on Home (home/Glance.astro) and on About, word for word.
// "; also select client work" came off on 4 December (Thomas: "remove also select client work"); the
// resume keeps its own wording.
export const OPEN_TO = 'Full-time roles in brand design, product design and design engineering.'
// The skills named on the case pages' roles; they open the JSON-LD's knowsAbout below.
export const SKILLS = ['Brand identity', 'Product design', 'Design systems', 'UX and UI design', 'Art direction', 'Campaign design', 'Front-end development', 'Accessibility (WCAG)']
// Design tools first, then the build tools (Thomas, 11 November: his list; 14 November: more of the
// tools the case pages name, so no check against the data; 4 December: Grok Build).
export const TOOLS = ['Figma', 'Illustrator', 'Photoshop', 'InDesign', 'Procreate', 'Linearity Curve', 'Framer', 'Webflow', 'React', 'Vite', 'Astro', 'Cloudflare', 'Vercel', 'Supabase', 'Stripe', 'Meta Ads', 'Claude Code', 'Grok Build']

// JSON-LD (10-copy 5). Every value matches visible text; no address (answers, round 1, 9).
export const PERSON = {
  '@type': 'Person',
  '@id': `${SITE}/#thomas`,
  name: 'Thomas Kramer',
  jobTitle: 'Brand and product designer',
  description: 'Brand and product designer who builds what he designs. Thomas Kramer designed and built Underline and Nydex, and has run TAKramer Designs since 2021.',
  url: SITE,
  email: `mailto:${EMAIL}`,
  alumniOf: 'University of North Carolina at Charlotte',
  // Skills and tools named on the case pages (roles and "Made with"), so an answer engine reads a
  // designer first. The usage panel's AI tools stay on the page; two remain here (AEO audit, 7 Nov).
  knowsAbout: [...SKILLS, 'Figma', 'Adobe Illustrator', 'Adobe Photoshop', 'Adobe InDesign', 'React', 'Claude Code', 'AI tools'],
  // A city, not an address (the footer clock reads CLT).
  homeLocation: { '@type': 'City', name: 'Charlotte', containedInPlace: { '@type': 'State', name: 'North Carolina', containedInPlace: { '@type': 'Country', name: 'United States' } } },
  worksFor: { '@id': `${SITE}/#studio` },
  sameAs: [...SOCIAL.map(([, href]) => href), 'https://portfolios.here/thomas-kramer'],
}

// The studio named in Experience ("TAKramer Designs, Jan 2021 to present").
export const STUDIO = {
  '@type': 'Organization',
  '@id': `${SITE}/#studio`,
  name: 'TAKramer Designs',
  url: SITE,
  foundingDate: '2021',
  founder: { '@id': `${SITE}/#thomas` },
  areaServed: 'Charlotte, North Carolina',
}

export const WEBSITE = {
  '@type': 'WebSite',
  '@id': `${SITE}/#site`,
  name: 'TAKramer Designs',
  alternateName: 'Thomas Kramer',
  url: SITE,
  description: 'The portfolio of Thomas Kramer, brand and product designer, with case studies, logos and one-off pieces.',
  author: { '@id': `${SITE}/#thomas` },
}
