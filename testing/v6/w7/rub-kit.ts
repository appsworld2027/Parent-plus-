// Lane RUB: the admin pages carry the hosted address; here every such call is answered by the local gateway, and anything else outside 127.0.0.1 is cut off.
import { createHash } from 'node:crypto';
import type { BrowserContext, Page } from '@playwright/test';
import { PASS, sql } from './real';
export const GATE = 'http://127.0.0.1:54321', APP = 'http://127.0.0.1:18092', KEY = 'sb_publishable_local', EV = '/home/user/Parent-plus-/testing/results/2026-12-23/Q280-v6-w7-batch9/evidence/';
export type Call = { t: number; m: string; u: string; s: number; in?: string };
export async function localOnly(ctx: BrowserContext, calls: Call[] = []) {
  await ctx.route(u => u.hostname !== '127.0.0.1', async r => {
    const q = r.request(), u = new URL(q.url()); if (!u.hostname.endsWith('.supabase.co')) return r.abort();
    if (q.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, apikey, content-type, prefer', 'access-control-allow-methods': '*' } });
    const h: Record<string, string> = {}; for (const k of ['authorization', 'content-type', 'prefer', 'apikey']) { const v = q.headers()[k]; if (v) h[k] = v; }
    const a = await fetch(GATE + u.pathname + u.search, { method: q.method(), headers: h, body: q.postData() ?? undefined }), body = await a.text();
    calls.push({ t: Date.now(), m: q.method(), u: u.pathname + u.search, s: a.status, in: q.postData()?.slice(0, 200) });
    await r.fulfill({ status: a.status, headers: { 'access-control-allow-origin': '*', 'content-type': a.headers.get('content-type') ?? 'application/json' }, body: a.status === 204 ? '' : body }).catch(() => undefined);
  }); return calls;
}
export async function api(path: string, body?: unknown, token?: string, method = 'POST') { const r = await fetch(GATE + path, { method, headers: { apikey: KEY, 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) }), t = await r.text(); let j: any = t; try { j = JSON.parse(t); } catch { /* text */ } return { s: r.status, j }; }
export const login = (email: string, password = PASS) => api('/auth/v1/token?grant_type=password', { email, password });
export async function account(email: string, admin = false) { const r = await api('/auth/v1/signup', { email, password: PASS }); if (admin) sql(`insert into coach_private.provider_admins(user_id) select id from auth.users where email='${email}' on conflict do nothing`); return r; }
export const hashOf = (email: string) => sql(`select recovery_token from auth.users where email='${email}'`)[0] ?? '';
/** The six digits of the e-mail: the service keeps sha224(e-mail + digits), so on this disposable database they can be found by trying. */
export function codeOf(email: string) { const want = hashOf(email).replace(/^pkce_/, ''); for (let i = 0; i < 1e6; i++) { const c = String(i).padStart(6, '0'); if (createHash('sha224').update(email + c).digest('hex') === want) return c; } return ''; }
export const linkOf = (hash: string, to = `${APP}/admin/index.html`) => `${GATE}/auth/v1/verify?token=${hash}&type=recovery&redirect_to=${encodeURIComponent(to)}`;
/** Lets this account ask again at once (the service's own pause is a minute). */
export const earlier = (email: string, how = '2 minutes') => sql(`update auth.users set recovery_sent_at=recovery_sent_at-interval '${how}' where email='${email}'`);
export const msg = (page: Page) => page.locator('#fpmsg').innerText();
export async function ask(page: Page, email: string) { if (!await page.locator('#fp1').isVisible()) await page.locator('#forgot').click(); await page.locator('#fpem').fill(email); await page.locator('#fp1 .btn').click(); await page.waitForFunction(() => document.querySelector('#fpmsg')!.textContent !== '' || !(document.querySelector('#fp2') as HTMLElement).hidden, undefined, { timeout: 8000 }); return msg(page); }
