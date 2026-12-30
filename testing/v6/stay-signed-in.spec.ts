// The founder's yes of 29 Dec 2026 (fb16-s5-session): a coach stays signed in on their own phone after the page is closed. On the real production build, with a browser that is really closed and opened again on the same phone. Fictional data only.
import { chromium, expect, type BrowserContext, type Page } from '@playwright/test';
import { SUBJECTS, button, calls, openHome, prepareWords, sheet } from './class-review.support';
import { test } from './productionSite';

const path = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, WORDS = 'Aarav enjoyed the crayons', DAY = 86_400_000, OPENED = 'only opened';
type As = { second?: boolean; ended?: boolean; days?: number; hours?: number; /** Milliseconds the login service takes to renew. */ slow?: number };
const later = (hours: number) => new Date(Date.parse('2026-12-21T11:35:00Z') + hours * 3_600_000);
/** Added last, so it stands before the pretend server: another coach, a sign-in the server has ended, or a later day. */
async function answers(page: Page, { second, ended, days = 0, hours = 0, slow = 0 }: As, form: boolean) {
  const go = page.goto.bind(page);
  page.goto = async (...a: Parameters<Page['goto']>) => {
    if (days || hours) await page.clock.setFixedTime(later(days * 24 + hours));
    await page.addInitScript(o => {
      const w = window as any, inner = w.fetch;
      w.fetch = async (i: any, init?: any) => {
        const url = String(i?.url ?? i);
        if (o.ended && (url.includes('/auth/v1/user') || url.includes('grant_type=refresh_token'))) return new Response(JSON.stringify({ code: 'session_not_found', message: 'gone' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
        if (url.includes('/auth/v1/') && !navigator.onLine) throw new TypeError('Failed to fetch');
        let r = await inner(i, init);
        if (/\/auth\/v1\/token/.test(url) && r.ok) { // as the real service: each sign-in has a number of its own, which its renewed keys keep, and every key is new
          const asked = JSON.parse(String(init?.body ?? '{}')), renewed = String(asked.refresh_token ?? '').split('.'), sid = renewed[1] ?? crypto.randomUUID(), b = await r.json(), [h, p] = b.access_token.split('.');
          if (o.slow && url.includes('refresh_token')) await new Promise(d => setTimeout(d, o.slow));
          r = Response.json({ ...b, refresh_token: `secret.${sid}.${crypto.randomUUID()}`, access_token: `${h}.${btoa(JSON.stringify({ ...JSON.parse(atob(p)), session_id: sid, iat: b.expires_at - 3600 })).replace(/=/g, '')}.${crypto.randomUUID()}` });
        }
        if (!o.second || !/\/auth\/v1\/(token|user)/.test(url)) return r;
        const b = await r.json(), id = '00000000-0000-0000-0000-000000000002', of = (u: any) => ({ ...u, id, email: 'second@example.test' }), [h, p, s] = String(b.access_token ?? '').split('.'); // the key names its coach, as the real one
        return Response.json(b.user ? { ...b, access_token: `${h}.${btoa(JSON.stringify({ ...JSON.parse(atob(p!)), sub: id })).replace(/=/g, '')}.${s}`, user: of(b.user) } : of(b));
      };
    }, { second, ended, slow }); const r = await go(...a); if (!form) throw new Error(OPENED); return r;
  };
}
/** `form`: the sign-in is asked for and filled in. Otherwise the page is only opened, and whoever is signed in is in. */
async function come(phone: BrowserContext, form: boolean, as: As = {}): Promise<Page> {
  const page = await phone.newPage(); await answers(page, as, form); await openHome(page).catch(e => { if (e.message !== OPENED) throw e; }); return page;
}
const home = (page: Page) => expect(page.getByTestId('v6-today')).toBeVisible(), out = (page: Page) => expect(button(page, 'I already have an account').or(button(page, 'Sign in')).first()).toBeVisible();
const kept = (page: Page) => page.evaluate(() => [...Object.keys(localStorage), ...Object.keys(sessionStorage)].filter(k => k.startsWith('sb-')).length);
const saves = async (page: Page) => (await calls(page)).filter(([n]) => n === 'save_class_review').length;
/** One phone: each `open` is the browser started anew on the same folder. */
function phoneOf(dir: string, baseURL: string) { let now: BrowserContext | null = null; return { open: async () => { await now?.close(); return (now = await chromium.launchPersistentContext(dir, { ...(path && { executablePath: path }), baseURL, viewport: { width: 390, height: 812 } })); }, close: async () => now?.close() }; }
const waits = async (page: Page, phone: BrowserContext) => { await page.getByText('Review Beginners', { exact: true }).click(); await prepareWords(page, WORDS); await phone.setOffline(true); await button(page, /^Save \d+ notes?$/).click(); await expect.poll(() => page.evaluate(() => localStorage.getItem('parentplus.outbox.v1') ?? '')).toContain('crayons'); await expect(sheet(page)).toBeVisible(); };

test.describe.configure({ timeout: 90_000 });
test('closed and opened again: still in, with no form; signed out: nothing of it stays, also after another start', async ({ site }, info) => {
  const phone = phoneOf(info.outputPath('phone'), site.url); await home(await come(await phone.open(), true));
  const again = await come(await phone.open(), false); await home(again);
  await button(again, 'Menu').first().click(); await button(again, /Settings/).click(); await button(again, 'Sign out').click(); await out(again); expect(await kept(again)).toBe(0);
  const last = await come(await phone.open(), false); await out(last); await expect(last.getByTestId('v6-today')).toHaveCount(0); await phone.close();
});
test('a review saved without a connection goes once, by itself, after the page was closed', async ({ site }, info) => {
  const phone = phoneOf(info.outputPath('phone'), site.url), first = await phone.open(), page = await come(first, true); await waits(page, first); expect(await saves(page)).toBe(0);
  const again = await come(await phone.open(), false); await home(again); await expect.poll(() => saves(again)).toBe(1); await expect.poll(() => again.evaluate(() => localStorage.getItem('parentplus.outbox.v1') ?? '')).not.toContain('crayons');
  const third = await come(await phone.open(), false); await home(third); await third.waitForTimeout(1_000); expect(await saves(third)).toBe(0); await phone.close();
});
test('the server has ended the sign-in: the form, nothing private, Back included; a second coach sees and sends nothing of the first, whose review goes when they come back', async ({ site }, info) => {
  const phone = phoneOf(info.outputPath('phone'), site.url), first = await phone.open(); await waits(await come(first, true), first);
  const ended = await come(await phone.open(), false, { ended: true }); await out(ended); expect(await kept(ended)).toBe(0); await expect(ended.getByText(/Beginners|crayons/)).toHaveCount(0); await ended.goBack().catch(() => null); await expect(ended.getByTestId('v6-today')).toHaveCount(0);
  const ben = await come(await phone.open(), true, { second: true }); await home(ben); await ben.waitForTimeout(1_000); expect(await saves(ben)).toBe(0); await expect(ben.getByText(/crayons/)).toHaveCount(0);
  await button(ben, 'Menu').first().click(); await button(ben, /Settings/).click(); await button(ben, 'Sign out').click(); await out(ben); expect(await kept(ben)).toBe(0);
  const ana = await come(await phone.open(), true); await expect.poll(() => saves(ana)).toBe(1); await phone.close();
});
test('a phone nobody used for 31 days asks again', async ({ site }, info) => {
  const phone = phoneOf(info.outputPath('phone'), site.url); await home(await come(await phone.open(), true));
  const late = await come(await phone.open(), false, { days: 31 }); await out(late); expect(await kept(late)).toBe(0); await phone.close();
});
/** Places that still hold something of the coach's sign-in: a key, their address. Whatever it is called. */
const left = (page: Page) => page.evaluate(() => [localStorage, sessionStorage].flatMap(a => Object.keys(a).filter(k => !k.startsWith('__') && /secret\.|coach@example/.test(decodeURIComponent(a.getItem(k)!.replace(/%(?![0-9a-f]{2})/gi, ''))))));
const settings = async (page: Page) => { await button(page, 'Menu').first().click(); await button(page, /Settings/).click(); await expect(button(page, 'Sign out')).toBeVisible(); };
for (const [how, slow, after] of [['without a connection, closed after 5 seconds', 0, 5_000], ['without a connection, closed at once', 0, 300], ['with a login service that needs 6 seconds, closed after 2', 6_000, 2_000]] as const) test(`S5-A4-13: signed out ${how}, two hours after the last renewal: opened again, nobody is in`, async ({ site }, info) => {
  const phone = phoneOf(info.outputPath('phone'), site.url), first = await phone.open(), page = await come(first, true, { slow }); await home(page); await settings(page);
  if (!slow) await first.setOffline(true); await page.clock.setFixedTime(later(2)); await button(page, 'Sign out').click(); await page.waitForTimeout(after);
  const again = await come(await phone.open(), false, { hours: 2 }); await out(again); await expect(again.getByTestId('v6-today')).toHaveCount(0); expect(await left(again)).toEqual([]); await phone.close();
});
test('S5-A4-14: two tabs renew at the same moment, again and again: one copy, and after the sign-out none, in both', async ({ site }, info) => {
  const phone = phoneOf(info.outputPath('phone'), site.url), first = await phone.open(); await home(await come(first, true)); let tabs: Page[] = [];
  for (const hours of [2, 4, 6, 8]) { await Promise.all(tabs.map(t => t.close())); tabs = await Promise.all([come(first, false, { hours }), come(first, false, { hours })]); await Promise.all(tabs.map(home)); expect(await left(tabs[0]!)).toHaveLength(1); }
  await settings(tabs[0]!); await button(tabs[0]!, 'Sign out').click(); await Promise.all(tabs.map(out)); for (const t of tabs) expect(await left(t)).toEqual([]); await phone.close();
});
test('S5-A4-14: another tab is just renewing when the coach signs out: its late answer brings nothing back', async ({ site }, info) => {
  const phone = phoneOf(info.outputPath('phone'), site.url), first = await phone.open(), page = await come(first, true); await home(page); await settings(page);
  const late = await come(first, false, { hours: 2, slow: 2_500 }); await page.waitForTimeout(500); await button(page, 'Sign out').click(); await out(page); await out(late); await page.waitForTimeout(3_000); expect(await left(page)).toEqual([]); await out(late);
  const again = await come(await phone.open(), false, { hours: 2 }); await out(again); expect(await left(again)).toEqual([]); await phone.close();
});
const form = async (page: Page) => { await button(page, 'I already have an account').click(); await page.getByLabel('Email', { exact: true }).fill('second@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await button(page, 'Sign in').click(); };
for (const [how, deaf] of [['hears of it from the browser alone', false], ['hears of it from nobody', true]] as const) test(`S5-A4-09, 17: a second coach signs in in a window beside the first one, which ${how}: it lets go, nothing of the first goes out as the second, and the words stay the first one's`, async ({ site }, info) => {
  const phone = phoneOf(info.outputPath('phone'), site.url), both = await phone.open(), went: string[] = []; await both.addInitScript(silent => { BroadcastChannel.prototype.postMessage = () => undefined; if (silent) { const add = window.addEventListener; window.addEventListener = function (this: Window, n: string, ...rest: any[]) { if (n !== 'storage') (add as any).call(this, n, ...rest); } as typeof add; } }, deaf);
  const b = await come(both, false, { second: true }); await out(b); const a = await come(both, true); await home(a); await a.getByText('Review Beginners', { exact: true }).click(); await prepareWords(a, WORDS);
  await a.exposeFunction('__went', (who: string) => { went.push(who); }); await a.evaluate(() => { const w = window as any, inner = w.fetch; w.__first = true; w.fetch = (i: any, o?: any) => { try { w.__went(JSON.parse(atob(new Headers(o?.headers).get('authorization')!.split('.')[1]!)).sub); } catch { /* nobody's key */ } return inner(i, o); }; });
  await form(b); await home(b); if (deaf) { await expect(a.getByText('Check your review', { exact: true })).toBeVisible(); await button(a, /^Save \d+ notes?$/).click(); }
  await expect.poll(() => a.evaluate(() => (window as any).__first ?? 'opened again').catch(() => null)).toBe('opened again'); await home(a); await expect(a.getByText(/crayons/)).toHaveCount(0); expect(went.filter(x => x.endsWith('2'))).toEqual([]);
  if (deaf) { expect(await a.evaluate(() => localStorage.getItem('parentplus.outbox.v1'))).toContain('crayons'); await a.waitForTimeout(1_000); } for (const p of [a, b]) expect(await saves(p)).toBe(0); await phone.close();
});
