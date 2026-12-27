// Lane RUB: a stand-in for the storage service alone (it does not run here). It asks the REAL database rule (row security on storage.objects as the signed-in person) before it hands out a link, writes the end time into the link, and refuses a link whose time is over, as the service does.
import { readFileSync } from 'node:fs';
import type { BrowserContext, Page } from '@playwright/test';
import { sql } from './real';
export const D = '/tmp/claude-0/s/088294314898/scratchpad/rub/', v = JSON.parse(readFileSync(D + 'main.json', 'utf8'));
export type Net = { signs: { t: number; life: number; path: string; ok: boolean }[]; gets: { t: number; s: number; url: string }[]; delay: number; piece: number; off: boolean };
const may = (sub: string, path: string) => sql(`begin; set local role authenticated; select set_config('request.jwt.claims','{"sub":"${sub}","role":"authenticated"}',true); select 'n='||count(*) from storage.objects where bucket_id='parentplus-class-media' and name='${path}'; commit`).includes('n=1');
export function serve(url: string, range?: string, piece = 0) {
  const u = new URL(url), path = decodeURIComponent(u.pathname.split('/parentplus-class-media/')[1]), end = Number(/exp(\d+)/.exec(u.searchParams.get('token') ?? '')?.[1] ?? 0);
  if (Date.now() > end) return { status: 400, headers: { 'content-type': 'application/json', 'access-control-allow-origin': '*' }, body: Buffer.from('{"statusCode":"400","error":"InvalidJWT","message":"\\"exp\\" claim timestamp check failed"}') };
  const m = v.media.find((x: any) => x.path === path), all = m.file ? readFileSync(D + m.file) : Buffer.alloc(5000, 7), type = path.endsWith('png') ? 'image/png' : path.endsWith('webm') ? 'video/webm' : 'video/mp4', h: Record<string, string> = { 'content-type': type, 'accept-ranges': 'bytes', 'access-control-allow-origin': '*', 'cache-control': 'no-store' };
  const r = /bytes=(\d+)-(\d*)/.exec(range ?? ''); if (!r) return { status: 200, headers: h, body: all };
  const a = Number(r[1]), z = Math.min(all.length - 1, r[2] ? Number(r[2]) : all.length - 1, piece ? a + piece - 1 : all.length); return { status: 206, headers: { ...h, 'content-range': `bytes ${a}-${z}/${all.length}` }, body: all.subarray(a, z + 1) };
}
export async function storage(ctx: BrowserContext): Promise<Net> {
  const n: Net = { signs: [], gets: [], delay: 0, piece: 0, off: false };
  await ctx.route(/\/storage\/v1\/object\/sign\//, async r => {
    const q = r.request(); if (n.off) return r.abort('internetdisconnected'); if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*, authorization, apikey, content-type, x-client-info', 'access-control-allow-methods': '*' } });
    if (q.method() === 'POST') { const path = decodeURIComponent(new URL(q.url()).pathname.split('/parentplus-class-media/')[1]), sub = JSON.parse(Buffer.from((q.headers().authorization ?? '').split('.')[1] ?? 'e30', 'base64url').toString() || '{}').sub ?? '', life = q.postDataJSON().expiresIn, ok = !!sub && may(sub, path); n.signs.push({ t: Date.now(), life, path, ok });
      if (n.delay) await new Promise(x => setTimeout(x, n.delay)); return r.fulfill({ status: ok ? 200 : 400, headers: { 'access-control-allow-origin': '*' }, contentType: 'application/json', body: JSON.stringify(ok ? { signedURL: `/object/sign/parentplus-class-media/${path}?token=exp${Date.now() + life * 1000}n${n.signs.length}` } : { statusCode: '404', error: 'not_found', message: 'Object not found' }) }).catch(() => undefined); }
    if (n.delay) await new Promise(x => setTimeout(x, n.delay)); const a = serve(q.url(), q.headers().range, n.piece); n.gets.push({ t: Date.now(), s: a.status, url: q.url() }); return r.fulfill(a).catch(() => undefined);
  }); return n;
}
export const words = async (p: Page) => (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ');
export const button = (p: Page, i: number, note: string) => p.getByRole('button', { name: `Prepare private class media ${i}`, exact: true }).nth(note === 'many' ? 0 : 0);
