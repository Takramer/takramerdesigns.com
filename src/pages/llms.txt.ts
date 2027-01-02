import type { APIRoute } from 'astro'
import { BY, WORK, TOP, type Top } from '../data/projects'
import { STUDY } from '../data/studies'
import { WEBSITES } from '../data/websites'
import { SITE, EMAIL, RESUMES, PORTFOLIO_PDF, OPEN_TO, EXPERIENCE, EDUCATION, PERSON, WEBSITE } from '../data/site'

// /llms.txt (Part 11, 6 December; llmstxt.org): the site in plain text for an answer engine, built from
// the copy the pages already use, so it never says what a page does not. Who he is, the roles he wants,
// then every published case in /work's order with its line and, where it has one, its 60-second top.
const plain = (t: string) => t.replace(/[  ]/g, ' ')
const SITES = Object.fromEntries(WEBSITES.map((w) => [w.slug, w]))
const SECTIONS: [string, string[]][] = [['Featured', WORK.featured], ['Product', WORK.product], ['Brand', WORK.brand], ['Studies', WORK.studies], ['Sites', WORK.websites]]
const entry = (slug: string) => {
  const p = BY[slug], s = STUDY[slug], w = SITES[slug]
  const [kind, e] = p ? ['projects', p] : s ? ['studies', s] : ['websites', w]
  const top = (e as { top?: Top }).top
  return [
    `- [${plain(e.name)}](${SITE}/${kind}/${slug}): ${plain(e.line)}`,
    ...(top ? TOP.filter(([k]) => top[k]).map(([k, label]) => `  ${label}: ${plain(top[k]!)}`) : []),
  ].join('\n')
}

const body = [
  '# Thomas Kramer, TAKramer Designs',
  `> ${PERSON.description} ${WEBSITE.description}`,
  `Based in Charlotte, North Carolina. Open to: ${OPEN_TO}`, // At a glance's two rows, word for word
  `Email: ${EMAIL}\n${RESUMES.map(([n, u]) => `${n} resume (PDF): ${SITE}${u}`).join('\n')}\nPortfolio (PDF): ${SITE}${PORTFOLIO_PDF}`,
  '## Roles',
  [...EXPERIENCE.map((x) => `- ${x.title}, ${x.where}, ${x.dates}. ${plain(x.line)}`), ...EDUCATION.map((x) => `- ${x.title}, ${x.where}, ${x.dates}.${x.line ? ` ${plain(x.line)}` : ''}`)].join('\n'),
  ...SECTIONS.flatMap(([h, slugs]) => [`## ${h}`, slugs.map(entry).join('\n')]),
  '## Pages',
  [['Work', '/work'], ['Sites', '/websites'], ['About', '/about'], ['One-offs', '/one-offs'], ['Logos', '/logos'], ['Contact', '/contact'], ['Nydex test names', '/nydex-tests.txt']].map(([n, u]) => `- [${n}](${SITE}${u})`).join('\n'),
].join('\n\n')

export const GET: APIRoute = () => new Response(`${body}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
