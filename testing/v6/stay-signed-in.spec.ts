// The founder's yes of 29 Dec 2026 (fb16-s5-session): a coach stays signed in on their own phone after the page is closed. On the real production build, with a browser that is really closed and opened again on the same phone. Fictional data only.
import { chromium, expect, type BrowserContext, type Page } from '@playwright/test';
import { SUBJECTS, button, calls, openHome, prepareWords, sheet } from './class-review.support';
import { test } from './productionSite';

const path = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, WORDS = 'Aarav enjoyed the crayons', DAY = 86_400_000, OPENED = 'only opened';
type As = { second?: boolean; ended?: boolean; days?: number };
/** Added last, so it stands before the pretend server: another coach, a sign-in the server has ended, or a later day. */
async function answers(page: Page, { second, ended, days = 0 }: As, form: boolean) {
  const go = page.goto.bind(page);
  page.goto = async (...a: Parameters<Page['goto']>) => {
    if (days) await page.clock.setFixedTime(new Date(Date.parse('2026-12-21T11:35:00Z') + days * DAY));
    await page.addInitScript(o => {
      const w = window as any, inner = w.fetch;
      w.fetch = async (i: any, init?: any) => {
        const url = String(i?.url ?? i);
        if (o.ended && (url.includes('/auth/v1/user') || url.includes('grant_type=refresh_token'))) return new Response(JSON.stringify({ code: 'session_not_found', message: 'gone' }), { status: 403, headers: { 'Content-Type': 'application/json' } });
        const r = await inner(i, init); if (!o.second || !/\/auth\/v1\/(token|user)/.test(url)) return r;
        const b = await r.json(), id = '00000000-0000-0000-0000-000000000002', of = (u: any) => ({ ...u, id, email: 'second@example.test' }); return Response.json(b.user ? { ...b, user: of(b.user) } : of(b));
      };
    }, { second, ended }); const r = await go(...a); if (!form) throw new Error(OPENED); return r;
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
