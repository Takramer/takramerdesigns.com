import type { APIRoute } from 'astro'
import tests from '../data/nydex-tests.json'
import { SITE } from '../data/site'

// Nydex's test names as one plain file (staff teardown, 3 December): the case links here instead of
// folding them into the page. Built from the snapshot lab/captures/nydex-tests.mjs writes; the names
// stay as the tests spell them.
const n = tests.reduce((a, f) => a + f.tests.length, 0)
const body = [
  `Nydex: all ${n} tests in ${tests.length} files, by file.`,
  'Every push to main runs the linter, these tests and a full build.',
  `${SITE}/projects/nydex`,
  ...tests.map((f) => `${f.file} (${f.tests.length})\n${f.tests.map((t) => `  ${t}`).join('\n')}`),
].join('\n\n')

export const GET: APIRoute = () => new Response(`${body}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
