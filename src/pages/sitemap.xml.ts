import type { APIRoute } from 'astro'
import { SITE } from '../data/site'
import { PROJECTS } from '../data/projects'
import { STUDIES } from '../data/studies'
import { WEBSITES } from '../data/websites'
import TOOLS from '../data/tools.json'

// Every indexable page; the 404 stays out. The projects and studies indexes redirect to /work (3 December), and the
// lists below skip UNPUBLISHED.
const paths = ['/', '/work', '/websites', ...WEBSITES.map((w) => `/websites/${w.slug}`), '/one-offs', '/logos', '/tools', ...TOOLS.tools.map((t) => `/tools/${t.slug}`), '/about', '/contact', '/style', '/terms-of-service', ...PROJECTS.map((p) => `/projects/${p.slug}`), ...STUDIES.map((s) => `/studies/${s.slug}`)]

export const GET: APIRoute = () =>
  new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${paths.map((p) => `  <url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`,
    { headers: { 'Content-Type': 'application/xml' } },
  )
