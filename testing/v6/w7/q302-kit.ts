// Lane Q302: final acceptance of V6-SCR-28 to 54, on the real local services, beside the prototype as it is locked (nothing in it is edited).
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Browser, Page } from '@playwright/test';
import { b, onboard, sql } from './real';
export { b, sql } from './real';
export const D = process.env.Q302_DIR ?? '/tmp/q302/';
export const WHO = [
  { id: 'drawing', proto: 'drawing', name: 'Ananya', gender: 'Female', subject: 'Drawing & Art', area: 'Indiranagar, Bengaluru', age: '5 – 12 years', kids: ['Aarav', 'Mira S', 'Mira K', 'Kabir', 'Diya', 'Rohan'] },
  { id: 'phonetics', proto: 'phonetics', name: 'Neha', gender: 'Female', subject: 'Phonetics & Reading', area: 'Aundh, Pune', age: '4 – 8 years', kids: ['Ishaan', 'Tara', 'Zoya', 'Ved', 'Anvi', 'Kiaan'] },
  { id: 'gymnastics', proto: 'gym', name: 'Arjun', gender: 'Male', subject: 'Gymnastics', area: 'Koramangala, Bengaluru', age: '4 – 10 years', kids: ['Rehan', 'Anika', 'Dev', 'Sana', 'Ira', 'Neil'] },
  { id: 'football', proto: 'football', name: 'Rahul', gender: 'Male', subject: 'Football', area: 'Navi Mumbai', age: '5 – 12 years', kids: ['Veer', 'Arnav', 'Kabir', 'Jai', 'Aryan', 'Neel'] },
] as const;
export type Who = (typeof WHO)[number];
export const mail = (w: { id: string }) => `q302-${w.id}@example.test`;
export const log = (f: string, o: unknown) => { const t = typeof o === 'string' ? o : JSON.stringify(o); appendFileSync(`${D}${f}.log`, t + '\n'); console.log(t.slice(0, 1500)); };
export const phone = async (br: Browser, more = {}) => { const c = await br.newContext({ viewport: { width: 390, height: 812 }, ignoreHTTPSErrors: true, timezoneId: 'Asia/Kolkata', permissions: ['clipboard-read', 'clipboard-write'], acceptDownloads: true, ...more }); const p = await c.newPage(); p.setDefaultTimeout(8000); return p; };
export async function remember(p: Page, k: string) { await p.context().storageState({ path: `${D}${k}.json` }); writeFileSync(`${D}${k}.session.json`, JSON.stringify(await p.evaluate(() => ({ ...sessionStorage })))); }
export async function visit(br: Browser, k: string, more = {}) {
  const p = await phone(br, { storageState: `${D}${k}.json`, ...more }), kept = JSON.parse(readFileSync(`${D}${k}.session.json`, 'utf8'));
  await p.context().addInitScript(k => { if (location.protocol.startsWith('http') && !sessionStorage.getItem('q302')) { for (const [n, v] of Object.entries(k)) sessionStorage.setItem(n, v as string); sessionStorage.setItem('q302', '1'); } }, kept);
  return p;
}
export const settled = async (p: Page) => { await p.waitForTimeout(300); for (let i = 0; i < 60 && await p.getByTestId('v6-loading').count(); i++) await p.waitForTimeout(150); await p.waitForTimeout(350); };
export const home = async (p: Page) => { await p.goto('/'); await p.getByTestId('v6-today').waitFor({ timeout: 20000 }); await settled(p); };
export const route = (p: Page) => p.evaluate(() => [...document.querySelectorAll('[data-testid^=v6-]')].map(e => e.getAttribute('data-testid')!).find(t => !/^v6-(body|toast|bottombar|loading)/.test(t)) ?? 'NONE');
export const words = (p: Page) => p.evaluate(() => (document.body as HTMLElement).innerText.replace(/\s*\n\s*/g, ' | '));
/** Every way in, as a coach taps it. */
export const PATHS: Record<string, (string | RegExp)[]> = {
  feedback: [/Feedback$/], library: ['PERSONALISE'], kit: ['Menu', /Marketing kit/], card: ['Menu', /Marketing kit/, /^Digital card/], qr: ['Menu', /Marketing kit/, /^QR code/], wa: ['Menu', /Marketing kit/, /^WhatsApp kit/], brochure: ['Menu', /Marketing kit/, /^Brochure/], creative: ['Menu', /Marketing kit/, /^Poster/], share: ['Menu', /Marketing kit/, /Create & share/],
  page: ['Menu', /Your page/], growth: ['Menu', /Growth/], glance: ['Menu', /Growth/, /at a glance/], observe: ['Menu', /Growth/, /Smart schedule/], sim: ['Menu', /Growth/, /simulator/], opps: ['Menu', /Growth/, /expansion/], inbox: ['Menu', /Enquiries/], menu: ['Menu'], fees: ['Menu', /Fees/], academy: ['Menu', /Academy/], settings: ['Menu', /Settings/], notif: ['Notifications'],
  par_open: ['Menu', /Your page/, /Open as a parent/], par_faq: ['Menu', /Your page/, /Open as a parent/, 'Ask a question'], par_enq: ['Menu', /Your page/, /Open as a parent/, 'Enquire now'],
};
export async function walk(p: Page, r: string) { await home(p); for (const x of PATHS[r]) { const l = typeof x === 'string' ? b(p, x) : b(p, x); await (String(x) === '/Feedback$/' ? l.last() : l.first()).click(); await settled(p); } }
export const PROTO = 'file://' + resolve('docs/product/coach-v6/prototype/coach-plus-v6.html');
const F = [[400, '400Regular'], [500, '500Medium'], [600, '600SemiBold'], [700, '700Bold'], [800, '800ExtraBold']].map(([w, n]) => `@font-face{font-family:'Plus Jakarta Sans';font-weight:${w};src:url(data:font/ttf;base64,${readFileSync(resolve('assets/fonts', `PlusJakartaSans_${n}.ttf`)).toString('base64')})}`).join('');
/** The prototype itself, only its drawn phone case and review badges hidden. */
export async function proto(br: Browser, w: Who, r: string, state = '') {
  const p = await br.newPage({ viewport: { width: 1200, height: 1000 } }); await p.route(/^https?:/, x => x.abort()); await p.goto(PROTO);
  await p.addStyleTag({ content: `${F} .frb,.frn{display:none!important}` });
  await p.evaluate(`S.fr=false;S.exp='${w.proto}';S.theme=0;S.pal=0;S.teach=null;setStage(7);${state};L[1]={route:'${r}',stack:[]};render()`); await p.waitForTimeout(500); return p;
}
export const lines = (p: Page, sel: string) => p.evaluate(s => (document.querySelector(s) as HTMLElement).innerText.split('\n').map(x => x.replace(/\s+/g, ' ').trim()).filter(Boolean), sel);
/** Words past an edge, clipped by their own box, or lying over other words. */
export const cut = (p: Page) => p.evaluate(() => { const bad: string[] = [], W = innerWidth, all: { t: string; r: DOMRect; e: Element }[] = [], w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) { const e = n.parentElement!; if (!n.textContent!.trim() || e.closest('svg,[data-testid=v6-toast],[aria-hidden=true]')) continue; const s = getComputedStyle(e); if (s.visibility === 'hidden' || s.opacity === '0') continue; const g = document.createRange(); g.selectNodeContents(n);
    for (const r of g.getClientRects()) { if (!r.width) continue; if (r.left < -.5 || r.right > W + .5) bad.push('EDGE ' + n.textContent); for (let u: Element | null = e; u && u !== document.body; u = u.parentElement) { const c = getComputedStyle(u), q = u.getBoundingClientRect(); if (/hidden|clip/.test(c.overflowX) && (r.left < q.left - 1.5 || r.right > q.right + 1.5)) { bad.push('CLIP ' + n.textContent); break; } if (/hidden|clip/.test(c.overflowY) && !/auto|scroll/.test(c.overflowY) && q.height < 400 && (r.bottom > q.bottom + 3 || r.top < q.top - 3)) { bad.push('CLIPY ' + n.textContent); break; } } all.push({ t: n.textContent!, r, e }); } }
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { const a = all[i], c = all[j]; if (a.e === c.e || a.e.closest('[data-testid=v6-bottombar]') || c.e.closest('[data-testid=v6-bottombar]')) continue; if (a.r.left < c.r.right - 2 && c.r.left < a.r.right - 2 && a.r.top < c.r.bottom - 5 && c.r.top < a.r.bottom - 5) bad.push(`OVER ${a.t} / ${c.t}`); }
  return [...new Set(bad)].slice(0, 12); });
export const academy = (w: { id: string }) => sql(`select a.id from academies a join auth.users u on u.id=a.owner_id where u.email='${mail(w)}'`)[0];
export { onboard };
export const HOST = 'https://coach.example.test';
/** The same build and services under a fictional https address: a QR code and the files are only made for an https page. */
export async function secure(br: Browser, w: { id: string } | null, more = {}) {
  const p = await phone(br, { baseURL: HOST, ...more }), ctx = p.context();
  await ctx.route(`${HOST}/**`, async r => { try { const h = { ...r.request().headers() }; delete h.origin; delete h.referer; await r.fulfill({ response: await r.fetch({ url: r.request().url().replace(HOST, 'http://127.0.0.1:18092'), headers: h }) }); } catch { /* the page went on */ } });
  // Chrome lets no public address call this computer, so the test makes the call.
  await ctx.route('https://127.0.0.1:54322/**', async r => { try { await r.fulfill({ response: await r.fetch() }); } catch { /* the page went on */ } });
  if (w) { await p.goto('/'); await b(p, 'I already have an account').click(); await p.getByLabel('Email', { exact: true }).fill(mail(w)); await p.getByLabel('Password', { exact: true }).fill('fictional-pass-9'); await b(p, 'Sign in').click(); await p.getByTestId('v6-today').waitFor({ timeout: 20000 }); await settled(p); }
  return p;
}
