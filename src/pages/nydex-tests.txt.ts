import type { APIRoute } from 'astro'
import tests from '../data/nydex-tests.json'
import { SITE } from '../data/site'

// Nydex's test names as one plain file (staff teardown, 3 December): the case links here instead of
// folding them into the page. The snapshot (1 January, nydex 8471e41)
// is the names from `vitest run --reporter=json` plus the 75 in e2e/ that run on every push, as the tests spell them
// (`playwright test --list`, without visual.spec.js: its 66 picture tests run only on a Mac).
const n = tests.reduce((a, f) => a + f.tests.length, 0)
const body = [
  `Nydex: all ${n} tests in ${tests.length} files, by file.`,
  'Every push to main runs the linter, these tests and a full build.',
  `${SITE}/projects/nydex`,
  ...tests.map((f) => `${f.file} (${f.tests.length})\n${f.tests.map((t) => `  ${t}`).join('\n')}`),
].join('\n\n')

export const GET: APIRoute = () => new Response(`${body}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
