// P307, V6.4 lines 3, 4 and 6: the real week-read, week-voice and scan-roster of a checkout on this machine, with a pretend Groq and Google. Nothing leaves the machine.
//   node --experimental-transform-types p8_functions.ts <checkout> <folder>     listens on 54400; the gate of the local stack sends /functions/v1 here
// <folder>/mode.json, read at every question: read, hear, see = ok | off (no key) | switch (off switch) | e500 | full | first (only the first model full) | slow | hang | bad | none
// <folder>/asked.log: what was asked, as numbers only (never words), so that this file cannot hide or make a leak. What the functions print goes to this program's own output.
import { createHmac } from 'node:crypto'; import { appendFileSync, readFileSync } from 'node:fs'; import { createServer } from 'node:http'; import { resolve } from 'node:path';
const app = resolve(process.argv[2]), dir = resolve(process.argv[3]), b64 = (s: string | Buffer) => Buffer.from(s).toString('base64url');
const head = b64('{"alg":"HS256","typ":"JWT"}') + '.' + b64(JSON.stringify({ role: 'service_role', iss: 'local', exp: 4102444800 })), service = head + '.' + createHmac('sha256', 'super-secret-jwt-token-with-at-least-32-characters-long').update(head).digest('base64url'); // the local dummy of stack/up.sh, not a secret
type How = { read?: string; hear?: string; see?: string; words?: string; classes?: unknown };
const how = (): How => { try { return JSON.parse(readFileSync(`${dir}/mode.json`, 'utf8')); } catch { return {}; } };
const env: Record<string, string> = { SUPABASE_URL: 'http://127.0.0.1:54321', SUPABASE_ANON_KEY: 'sb_publishable_example_public_test_key', SUPABASE_SERVICE_ROLE_KEY: service, GROQ_API_KEY: 'pretend', GOOGLE_CLOUD_VISION_API_KEY: 'pretend', WEEK_READ_AI: 'on' };
const made: ((r: Request) => Promise<Response>)[] = [];
(globalThis as any).Deno = { env: { get: (k: string) => env[k] }, serve: (h: (r: Request) => Promise<Response>) => { made.push(h); } };
const real = globalThis.fetch, json = (status: number, v: unknown) => new Response(JSON.stringify(v), { status, headers: { 'content-type': 'application/json' } });
const note = (v: unknown) => appendFileSync(`${dir}/asked.log`, JSON.stringify({ t: Date.now(), ...(v as object) }) + '\n');
const later = (ms: number, signal?: AbortSignal | null) => new Promise<void>((ok, no) => { const t = setTimeout(ok, ms); signal?.addEventListener('abort', () => { clearTimeout(t); no(new Error('aborted')); }, { once: true }); });
globalThis.fetch = (async (input: any, init?: any) => {
  const url = String(input?.url ?? input); if (url.startsWith('http://127.0.0.1:')) return real(input, init); const m = how();
  const trouble = async (mode = 'ok') => { if (mode === 'e500') return json(500, {}); if (mode === 'full') return json(429, {}); if (mode === 'slow') await later(6000, init?.signal); if (mode === 'hang') await later(120_000, init?.signal); return null; };
  if (url.includes('api.groq.com') && url.includes('chat')) {
    const q = JSON.parse(init.body), user = JSON.parse(q.messages[1].content); note({ who: 'read', model: q.model, mode: m.read ?? 'ok', length: user.words.length, keys: Object.keys(user) });
    const t = await trouble(m.read); if (t) return t; if (m.read === 'first' && q.model.includes('120b')) return json(429, {});
    const content = m.read === 'bad' ? '{"classes":"lots"}' : JSON.stringify({ classes: m.read === 'none' ? [] : m.classes ?? [] }); return json(200, { choices: [{ finish_reason: 'stop', message: { content } }] });
  }
  if (url.includes('api.groq.com')) { const f = (init.body as FormData).get('file') as Blob; note({ who: 'hear', mode: m.hear ?? 'ok', bytes: f.size }); return (await trouble(m.hear)) ?? json(200, { text: m.hear === 'none' ? '' : m.words ?? '', language: 'en' }); }
  if (url.includes('vision.googleapis.com')) { note({ who: 'see', mode: m.see ?? 'ok', bytes: String(init.body).length }); return (await trouble(m.see)) ?? json(200, { responses: [m.see === 'none' ? {} : { fullTextAnnotation: { text: m.words ?? '', pages: [] }, textAnnotations: [{ description: m.words ?? '' }] }] }); }
  note({ who: 'UNEXPECTED', url: url.slice(0, 80) }); throw new Error('No other host here');
}) as typeof fetch;
const one = async (name: string, tag = '') => { await import(`${app}/supabase/functions/${name}/index.ts${tag}`); return made.pop()!; };
const run: Record<string, (r: Request) => Promise<Response>> = { 'week-read': await one('week-read'), 'week-voice': await one('week-voice'), 'scan-roster': await one('scan-roster') };
env.WEEK_READ_AI = 'off'; const switched = await one('week-read', '?switch'); env.WEEK_READ_AI = 'on'; env.GROQ_API_KEY = ''; const noKey = await one('week-read', '?nokey'), noEar = await one('week-voice', '?nokey');
createServer((q, r) => { const parts: Buffer[] = []; q.on('data', c => parts.push(c)).on('end', async () => {
  const name = q.url!.replace(/^\/functions\/v1\//, '').replace(/\?.*/, ''), m = how(), h = name === 'week-read' && m.read === 'switch' ? switched : name === 'week-read' && m.read === 'off' ? noKey : name === 'week-voice' && m.hear === 'off' ? noEar : run[name];
  if (!h) { r.writeHead(503, { 'content-type': 'application/json', 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization' }); return r.end('{"code":"SETUP"}'); }
  const body = Buffer.concat(parts), a = await h(new Request('http://127.0.0.1' + q.url, { method: q.method, headers: q.headers as Record<string, string>, ...(body.length ? { body } : {}) })), out = Buffer.from(await a.arrayBuffer());
  if (q.method !== 'OPTIONS') note({ who: 'answer', name, status: a.status, code: a.status === 200 ? undefined : JSON.parse(out.toString()).code });
  r.writeHead(a.status, Object.fromEntries(a.headers)); r.end(out);
}); }).listen(54400, '127.0.0.1', () => console.log('functions ready'));
