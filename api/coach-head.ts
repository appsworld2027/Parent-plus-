// 8.14: Vercel function behind the rewrite /c/:ref -> /api/coach-head?ref=:ref (vercel.json). Returns the exported index.html with the
// page-specific head injected from the PUBLISHED snapshot. Any problem serves the default page with the present picture. Notes: docs/engineering/coach-v4plus/SEO-HEAD.md
import { SERVER_HEAD_INDEXING, addToHead, buildServerHead, defaultHead, injectHead, parsePublishedSnapshot, trustedOrigins } from '../src/coachpage/serverHead';
import { linkPicture } from '../src/library/link';
import { refFromPath } from '../src/coachpage/pageV2';
import publicClient from '../config/public-client.json';

// trusted: the only origins this function will ever fetch from or write into a tag; never derived from a request header.
export type HeadDeps = { fetch: typeof fetch; supabaseUrl: string; key: string; trusted: string[]; timeoutMs?: number };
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
  // A page is kept for a minute at most, so a closed one is soon silent. An answer without a page is not kept: the coach may publish the next moment.
  const send = (body: string, kept: string) => new Response(body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': kept } });
  const none = () => send(known ? addToHead(html, defaultHead(origin)) : html, 'no-store');
  try {
    const ref = refFromPath(`/c/${url.searchParams.get('ref') ?? ''}`) ?? refFromPath(url.pathname);
    if (!known || !ref || !deps.supabaseUrl || !deps.key) return none();
    // Both at once, so the picture costs no extra time. Without the page there is no head; without its subject and gender the present picture stands.
    const ask = (name: string) => deps.fetch(`${deps.supabaseUrl}/rest/v1/rpc/${name}`, { method: 'POST', headers: { apikey: deps.key, authorization: `Bearer ${deps.key}`, 'content-type': 'application/json' },
      body: JSON.stringify({ p_ref: ref.ref }), signal: AbortSignal.timeout(deps.timeoutMs ?? RPC_TIMEOUT_MS) }).then(r => (r.ok ? r.json() as Promise<unknown> : null));
    const [page, extra] = await Promise.all([ask('public_coach_page_v2'), ask('v6_page_extra').catch(() => null)]);
    const snap = parsePublishedSnapshot(page), name = (extra as { name?: unknown } | null)?.name; // the name the page itself shows
    const head = buildServerHead(snap && { ...snap, coach_name: typeof name === 'string' && name.trim() ? name : snap.coach_name }, origin, ref.kind, SERVER_HEAD_INDEXING, linkPicture(extra) ?? undefined);
    return head ? send(injectHead(html, head), extra ? 'public, s-maxage=30, stale-while-revalidate=30' : 'no-store') : none(); // without the character: asked again next time
  } catch { return none(); }
}

export async function GET(request: Request): Promise<Response> {
  return handleCoachHead(request, { fetch, trusted: trustedOrigins(process.env), supabaseUrl: process.env.SUPABASE_URL ?? publicClient.supabaseUrl, key: process.env.SUPABASE_PUBLISHABLE_KEY ?? publicClient.supabasePublishableKey });
}
