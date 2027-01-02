import type { APIRoute } from 'astro'
import { ART_CSS } from '../components/foot/art'

// The footer's ASCII mark as one cached stylesheet (src/components/foot/art.ts).
export const GET: APIRoute = () => new Response(ART_CSS, { headers: { 'Content-Type': 'text/css; charset=utf-8' } })
