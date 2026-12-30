// The stand-in for everything the Voice lab page talks to, one pair per test: our address (the page, with the headers of vercel.json as Vercel sends them) and the database service with sign-in, library_admin_check and the eight doors of voice-lab.
// Every answer can be set; every request is kept as it arrived. Nothing leaves this computer.
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { extname, join, normalize, resolve } from 'node:path';
import client from '../../../config/public-client.json' with { type: 'json' };
import { DO, LAB, LAB_ERRORS, LAB_PATH, SERVICES, type Choice, type Do, type LabError, type LabService, type Left, type PromptVersion } from '../../../supabase/functions/_shared/voice-lab/contract.ts';
import { OPTIONS, feedback, sent, transcript } from './samples.ts';

const ROOT = resolve(__dirname, '../../..');
/** One request to the stand-in. `sound`: the bytes of the WAV of `transcribe`. */
export type Call = { door: Do | string; headers: Record<string, string>; json: any; form: Record<string, string>; sound: Uint8Array | null };
/** What a door answers: an answer of the contract; or `raw`, what a gateway would say; or `drop`: the line breaks. `after`: milliseconds to wait, Infinity: never. */
export type Reply = ({ ok: boolean } & Record<string, unknown>) | { raw: string; status: number } | { drop: true };
export type Door = (call: Call) => Reply | Promise<Reply>;
export const after = (ms: number, reply: Reply): Door => () => new Promise(done => { if (Number.isFinite(ms)) setTimeout(() => done(reply), ms); });

const read = async (q: IncomingMessage) => { const parts: Buffer[] = []; for await (const p of q) parts.push(p as Buffer); return Buffer.concat(parts); };
const listen = (s: Server) => new Promise<string>(done => { s.listen(0, '127.0.0.1', () => done(`http://127.0.0.1:${(s.address() as AddressInfo).port}`)); });
const close = (s: Server) => new Promise<void>(done => { s.closeAllConnections(); s.close(() => done()); });
const TYPES: Record<string, string> = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8' };
type Rule = { source: string; headers: { key: string; value: string }[] };

export class StandIn {
  /** Set false: this account is no admin; 'fail': the question cannot be answered. */ admin: boolean | 'fail' = true;
  /** Set false: wrong password. */ password = true;
  /** The session the page holds; put another one here and the old one is refused with 401. */ token = 'stand-in-session';
  left: Left = { ...OPTIONS.left }; prompts: PromptVersion[] = []; choice: (Choice & { at: string }) | null = null;
  /** Replace any of them: `server.doors.transcribe = () => ({ ok: false, code: 'FULL' })`. */
  doors: Record<Do, Door> = {
    options: () => ({ ok: true, ...OPTIONS, left: this.left }),
    transcribe: c => this.use(c.form.engine, () => ({ ok: true, ...transcript(), engine: c.form.engine })),
    feedback: c => this.use(c.json.engine, () => ({ ok: true, ...feedback(c.json.words), engine: c.json.engine, sent: [sent()] })),
    prompts: () => ({ ok: true, versions: this.prompts }),
    'prompt-save': c => { if (this.prompts.some(p => p.name.toLowerCase() === c.json.name.toLowerCase())) return { ok: false, code: 'TAKEN' }; if (this.prompts.length >= LAB.prompts) return { ok: false, code: 'MANY' }; const version = { id: `00000000-0000-4000-8000-${String(this.prompts.length + 1).padStart(12, '0')}`, name: c.json.name, instruction: c.json.instruction, at: new Date().toISOString() }; this.prompts.unshift(version); return { ok: true, version }; },
    'prompt-delete': c => { const n = this.prompts.length; this.prompts = this.prompts.filter(p => p.id !== c.json.id); return this.prompts.length < n ? { ok: true, id: c.json.id } : { ok: false, code: 'GONE' }; },
    choice: () => ({ ok: true, choice: this.choice }),
    'choice-save': c => { this.choice = { ...c.json, at: new Date().toISOString() }; return { ok: true, choice: this.choice! }; },
  };
  /** Every request to the eight doors, in order. */ calls: Call[] = [];
  /** Where the page and the database service stand in this test. */ page = ''; api = '';
  private servers: Server[] = [];
  /** Counts one request, as the server does before it calls. */
  use(engine: string, then: () => Reply): Reply { const s = (OPTIONS.options.find(o => o.option.id === engine)?.option.service ?? SERVICES.find(x => engine?.startsWith(x))) as LabService | undefined; if (!s) return { ok: false, code: 'INVALID' }; if (this.left[s] < 1) return { ok: false, code: 'LIMIT', left: this.left }; this.left = { ...this.left, [s]: this.left[s] - 1 }; return { ...then(), left: this.left } as Reply; }

  async start(built: Record<string, string>, extra: Record<string, string> = {}): Promise<this> {
    const api = createServer((q, r) => { void this.service(q, r).catch(() => r.destroy()); }), page = createServer((q, r) => this.file(q, r, built, extra));
    this.servers = [api, page]; this.api = await listen(api); this.page = await listen(page); return this;
  }
  async stop() { await Promise.all(this.servers.map(close)); }

  private async service(q: IncomingMessage, r: ServerResponse) {
    r.setHeader('Access-Control-Allow-Origin', '*'); r.setHeader('Access-Control-Allow-Headers', 'authorization, apikey, content-type, x-client-info'); r.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS'); r.setHeader('Cache-Control', 'no-store');
    const say = (status: number, body: unknown) => { r.statusCode = status; r.setHeader('Content-Type', 'application/json'); r.end(JSON.stringify(body)); };
    if (q.method === 'OPTIONS') { r.statusCode = 204; r.end(); return; }
    const url = new URL(q.url!, 'http://x'), bytes = await read(q), signed = q.headers.authorization === `Bearer ${this.token}`;
    if (url.pathname === '/auth/v1/token') { if (!this.password) return say(400, { error_code: 'invalid_credentials' }); return say(200, { access_token: this.token, refresh_token: 'stand-in-renew', expires_in: 3600 }); }
    if (url.pathname === '/auth/v1/logout') return say(200, {});
    if (!signed) return say(401, { ok: false, code: 'SIGN_IN' });
    if (url.pathname === '/rest/v1/rpc/library_admin_check') return this.admin === 'fail' ? say(500, { message: 'no' }) : say(200, this.admin);
    const door = url.pathname.startsWith(LAB_PATH) ? url.pathname.slice(LAB_PATH.length) : null; if (!door || !(DO as readonly string[]).includes(door)) return say(404, {});
    const call: Call = { door, headers: q.headers as Record<string, string>, json: null, form: {}, sound: null };
    if (/^multipart\//.test(q.headers['content-type'] ?? '')) { const f = await new Request('http://x', { method: 'POST', headers: { 'Content-Type': q.headers['content-type']! }, body: new Uint8Array(bytes) }).formData(); for (const [k, v] of (f as unknown as { entries(): Iterable<[string, string | Blob]> }).entries()) if (typeof v === 'string') call.form[k] = v; else call.sound = new Uint8Array(await v.arrayBuffer()); } else call.json = JSON.parse(bytes.toString('utf8') || 'null');
    this.calls.push(call); const a = await this.doors[door as Do](call); if (r.destroyed) return;
    if ('drop' in a) { r.destroy(); return; } if ('raw' in a) { r.statusCode = a.status as number; r.end(a.raw); return; }
    const code = (a as { code?: string }).code; say('ok' in a && a.ok ? 200 : LAB_ERRORS[code as LabError]?.status || 502, a);
  }

  private file(q: IncomingMessage, r: ServerResponse, built: Record<string, string>, extra: Record<string, string>) {
    const path = decodeURIComponent(new URL(q.url!, 'http://x').pathname), here = (t: string) => t.replaceAll(client.supabaseUrl, this.api);
    // As Vercel: of the rules that fit the address, the later one gives the header.
    for (const rule of (JSON.parse(readFileSync(join(ROOT, 'vercel.json'), 'utf8')) as { headers: Rule[] }).headers) if (!rule.source.includes(':') && new RegExp(`^${rule.source}$`).test(path)) for (const h of rule.headers) r.setHeader(h.key, here(h.value));
    r.setHeader('Content-Type', TYPES[extname(path)] ?? 'application/octet-stream'); r.setHeader('Cache-Control', 'public, max-age=0, must-revalidate');
    const made = extra[path] ?? (path.startsWith('/admin/voice/') ? built[path.slice('/admin/voice/'.length)] : undefined); if (made !== undefined) { r.end(here(made)); return; }
    const at = join(ROOT, 'public', normalize(path)); if (path.endsWith('/') || !at.startsWith(join(ROOT, 'public')) || !existsSync(at)) { r.statusCode = 404; r.end('Not here'); return; }
    r.end(/^\.(?:html|js)$/.test(extname(at)) ? here(readFileSync(at, 'utf8')) : readFileSync(at));
  }
}
