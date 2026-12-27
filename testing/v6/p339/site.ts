// P339: a small site for each test: a finished web export, compressed, with vercel.json's rules (404 for a missing script), and switches for what a bad line or a new version does. No page.route anywhere: it would switch the browser's own cache off.
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { appendFileSync, mkdirSync } from 'node:fs';
import type { Browser, Page } from '@playwright/test';
export const OUT = process.env.A3_OUT!, WEB = process.env.WEB!; mkdirSync(`${OUT}/shots`, { recursive: true });
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.ttf': 'font/ttf', '.ico': 'image/x-icon' }, PACKED = new Set(['.html', '.js', '.json', '.css', '.ttf']);
const kept = new Map<string, Buffer>();
export type How = 'ok' | 'hang' | 'cut' | '500' | '404';
export async function site(dir = `${WEB}/real-on`) {
  const s = { dir, url: '', how: (_f: string): How => 'ok', asked: [] as string[], pages: 0, close: () => {} };
  const server = createServer((q, r) => {
    const path = decodeURIComponent(new URL(q.url ?? '/', 'http://x').pathname), name = path.split('/').pop()!; let file = join(s.dir, path);
    if (path.endsWith('.js')) { s.asked.push(name); const how = s.how(name); if (how === 'hang') return; if (how === '500' || how === '404') { r.writeHead(+how).end(); return; } }
    const missing = !existsSync(file) || statSync(file).isDirectory();
    if (missing && /^\/(_expo|assets)\//.test(path)) { r.writeHead(404).end(); return; }
    if (missing) file = join(s.dir, 'index.html'); if (q.headers['sec-fetch-dest'] === 'document') s.pages++;
    const kind = extname(file), pack = PACKED.has(kind); if (!kept.has(file)) kept.set(file, pack ? gzipSync(readFileSync(file)) : readFileSync(file)); const body = kept.get(file)!;
    r.writeHead(200, { 'Content-Type': TYPES[kind] ?? 'application/octet-stream', 'Content-Length': body.length, ...(pack && { 'Content-Encoding': 'gzip' }), ...(/^\/_expo|^\/assets/.test(path) && { 'Cache-Control': 'public, max-age=31536000, immutable' }) });
    if (path.endsWith('.js') && s.how(name) === 'cut') { r.write(body.subarray(0, body.length >> 1)); setTimeout(() => r.destroy(), 200); return; }
    r.end(body);
  });
  await new Promise<void>(d => server.listen(0, '127.0.0.1', d)); s.url = `http://127.0.0.1:${(server.address() as any).port}`; s.close = () => { server.closeAllConnections(); server.close(); }; return s;
}
export const words = async (p: Page) => (await p.locator('body').innerText().catch(() => '')).replace(/\s*\n\s*/g, ' | ');
export const say = (id: string, x: unknown) => { const l = `${id}: ${typeof x === 'string' ? x : JSON.stringify(x)}`; console.log(l.slice(0, 900)); appendFileSync(`${OUT}/said.log`, l + '\n'); };
export async function check(id: string, ok: boolean, saw: unknown = '', p?: Page) { const l = `${ok ? 'ok  ' : 'BAD '} ${id}: ${(typeof saw === 'string' ? saw : JSON.stringify(saw)).slice(0, 420)}`; console.log(l); appendFileSync(`${OUT}/checks.log`, l + '\n'); if (p) await p.screenshot({ path: `${OUT}/shots/${id.replace(/[^\w-]+/g, '-')}.png` }); return ok; }
export const phone = async (br: Browser, url: string, more = {}) => { const c = await br.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true, timezoneId: 'Asia/Kolkata', baseURL: url, ...more }), p = await c.newPage(); p.setDefaultTimeout(12000); const log: string[] = []; p.on('pageerror', e => log.push(e.message)); (p as any).faults = log; return p; };
export const has = (loc: { waitFor: (o: any) => Promise<void> }, ms = 8000) => loc.waitFor({ state: 'visible', timeout: ms }).then(() => true, () => false);
/** 400 kbps and 400 ms, a processor four times slower: what the register measured on 6 December. */
export async function slow(p: Page, on = true) { const c = await p.context().newCDPSession(p); await c.send('Network.enable'); await c.send('Network.emulateNetworkConditions', on ? { offline: false, latency: 400, downloadThroughput: 50_000, uploadThroughput: 50_000 } : { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); await c.send('Emulation.setCPUThrottlingRate', { rate: on ? 4 : 1 }); }
