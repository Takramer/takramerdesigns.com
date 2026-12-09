// Every HTML page passes through tidy() once (lib/text.ts): hyphenated words and number-unit pairs
// held together with spans, so no invisible character enters the text. Runs in dev and at build.
import { defineMiddleware } from 'astro:middleware'
import { tidy } from './lib/text'

export const onRequest = defineMiddleware(async (_, next) => {
  const res = await next()
  if (!res.headers.get('content-type')?.includes('text/html')) return res
  return new Response(tidy(await res.text()), res)
})
