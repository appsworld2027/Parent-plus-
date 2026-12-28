// The real sign-in, database and settings of the three functions, on Supabase.
import { agreements, childNames, reserved, type Deps } from './http.ts';
declare const Deno: { env: { get(name: string): string | undefined }; serve(handler: (r: Request) => Promise<Response>): void };
/** Only these settings are read. */
const NAMES = ['REVIEW_WORDS_AI', 'REVIEW_WORDS_SERVICES', 'REVIEW_SORT_AI', 'REVIEW_SORT_SERVICES', 'MOMENT_NOTES_AI', 'MOMENT_NOTES_SERVICES', 'CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN', 'CLOUDFLARE_ZDR_CONFIRMED', 'GROQ_API_KEY', 'GROQ_ZDR_CONFIRMED'];
export function serve(create: (deps: Deps) => (r: Request) => Promise<Response>): void {
  const url = Deno.env.get('SUPABASE_URL') ?? '', pub = Deno.env.get('SUPABASE_ANON_KEY') ?? '', svc = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const rpc = async (name: string, args: object, key: string, bearer: string, signal: AbortSignal) => { const r = await fetch(`${url}/rest/v1/rpc/${name}`, { method: 'POST', signal, headers: { apikey: key, Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' }, body: JSON.stringify(args) }), body = await r.json().catch(() => null); return { ok: r.ok, code: r.ok ? '' : String(body?.code ?? ''), body }; };
  Deno.serve(create({ env: Object.fromEntries(NAMES.map(n => [n, Deno.env.get(n)])),
    async verifyUser(token, signal) { const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: pub, Authorization: `Bearer ${token}` }, signal }); return r.ok ? await r.json() : null; },
    async coach(academy, token, signal) { const r = await rpc('class_media_agreements', { p_academy: academy, p_session: null }, pub, token, signal); return agreements(r.ok, r.code, r.body); },
    async names(academy, signal) { const r = await rpc('ai_child_names', { p_academy: academy }, svc, svc, signal); return childNames(r.ok, r.body); },
    async reserve(academy, user, job, signal) { const r = await rpc('reserve_ai_use', { p_academy: academy, p_user: user, p_kind: job }, svc, svc, signal); return reserved(r.ok, r.code); } }));
}
