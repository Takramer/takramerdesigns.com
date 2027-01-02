// takramerdesigns.com, v3. Static pages on Cloudflare Pages; no client router, so the grow between
// pages is the browser's own cross-document view transition (redesign-v3/research/20).
import { defineConfig } from 'astro/config'
import react from '@astrojs/react'
import { appendFileSync, copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// The page's module holds the glass and the footer, nothing the first screen needs to paint, so the first cover's
// picture goes ahead of it (24 December). Astro writes that tag itself and has no option for its priority.
const lateScripts = {
  name: 'late-scripts',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const root = fileURLToPath(dir)
      for (const f of readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.html'))) {
        const h = readFileSync(root + f, 'utf8')
        writeFileSync(root + f, h.replaceAll('<script type="module" src="/_astro/', '<script type="module" fetchpriority="low" src="/_astro/'))
      }
    },
  },
}

// The `demo` branch builds demo.takramerdesigns.com: its / is the list of work waiting for a yes (/changes), and Home moves to /home.
const demo = process.env.CF_PAGES_BRANCH === 'demo'
if (demo) process.env.PUBLIC_DEMO = '1'
const demoSite = {
  name: 'demo-site',
  hooks: {
    'astro:build:done': ({ dir }) => {
      const root = fileURLToPath(dir)
      copyFileSync(root + 'index.html', root + 'home.html')
      appendFileSync(root + '_redirects', '\n/ /changes 302\n')
    },
  },
}

export default defineConfig({
  site: 'https://www.takramerdesigns.com',
  // Cloudflare Pages serves /projects/nydex.html at /projects/nydex, the live site's URLs.
  trailingSlash: 'never',
  build: { format: 'file', inlineStylesheets: 'auto' },
  devToolbar: { enabled: false },
  // Only for the Agentation island on preview builds (src/components/Notes.tsx).
  integrations: [react(), lateScripts, ...(demo ? [demoSite] : [])],
})
