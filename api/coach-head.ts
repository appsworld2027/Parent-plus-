// 8.14: Vercel function behind the rewrite /c/:ref -> /api/coach-head?ref=:ref (vercel.json). Returns the exported index.html with the
// page-specific head injected from the PUBLISHED snapshot. Any problem serves the unchanged default page. Notes: docs/engineering/coach-v4plus/SEO-HEAD.md
import { buildServerHead, injectHead, parsePublishedSnapshot, trustedOrigins } from '../src/coachpage/serverHead';
import { refFromPath } from '../src/coachpage/pageV2';
import publicClient from '../config/public-client.json';

// trusted: the only origins this function will ever fetch from or write into a tag; never derived from a request header.
export type HeadDeps = { fetch: typeof fetch; supabaseUrl: string; key: string; trusted: string[] };
const RPC_TIMEOUT_MS = 2500;

export async function handleCoachHead(request: Request, deps: HeadDeps): Promise<Response> {
  const url = new URL(request.url);
  const asked = `https://${(request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? url.host).split(',')[0].trim().toLowerCase()}`;
  // A foreign or spoofed host is never fetched from: the default page comes from our own first trusted origin and no head is injected.
  const known = deps.trusted.includes(asked); const origin = known ? asked : deps.trusted[0];
  if (!origin) return new Response('Page unavailable', { status: 502 });
  let html: string;
  try {
    const r = await deps.fetch(`${origin}/index.html`, { redirect: 'error' });
    if (!r.ok) return new Response('Page unavailable', { status: 502 });
    html = await r.text();
  } catch { return new Response('Page unavailable', { status: 502 }); }
  const out = (body: string) => new Response(body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, s-maxage=60, stale-while-revalidate=300' } });
  try {
    const ref = refFromPath(`/c/${url.searchParams.get('ref') ?? ''}`) ?? refFromPath(url.pathname);
    if (!known || !ref || !deps.supabaseUrl || !deps.key) return out(html);
    const r = await deps.fetch(`${deps.supabaseUrl}/rest/v1/rpc/public_coach_page_v2`, { method: 'POST', headers: { apikey: deps.key, authorization: `Bearer ${deps.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_ref: ref.ref }), signal: AbortSignal.timeout(RPC_TIMEOUT_MS) });
    if (!r.ok) return out(html);
    return out(injectHead(html, buildServerHead(parsePublishedSnapshot(await r.json()), origin, ref.kind)));
  } catch { return out(html); }
}

export async function GET(request: Request): Promise<Response> {
  return handleCoachHead(request, { fetch, trusted: trustedOrigins(process.env), supabaseUrl: process.env.SUPABASE_URL ?? publicClient.supabaseUrl, key: process.env.SUPABASE_PUBLISHABLE_KEY ?? publicClient.supabasePublishableKey });
}
