// V6-XSC-01 to 04: Reset password, Enter the code, New password and Check your email. V6 draws none of them, so there is no picture to compare with:
// the parts they share are measured against Create account in the same browser, and Create account is measured against the prototype (account.spec.ts).
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { measure, type Item } from './compare';
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const PAGES = {
  recover: async (page: Page) => { await page.goto('/'); await button(page, 'I already have an account').click(); await button(page, 'Forgot password?').click(); },
  code: async (page: Page) => { await PAGES.recover(page); await page.getByLabel('Email address', { exact: true }).fill('coach@example.test'); await button(page, 'Send recovery email').click(); await expect(page.getByText(/^If an account exists/)).toBeVisible(); await button(page, 'Enter the code from the email').click(); },
  'new-password': async (page: Page) => { await PAGES.recover(page); await page.getByLabel('Email address', { exact: true }).fill('coach@example.test'); await button(page, 'Send recovery email').click(); await expect(page.getByText(/^If an account exists/)).toBeVisible(); await page.goto('/auth/recovery?code=fictional-one-time-code'); },
  'check-email': async (page: Page) => { await page.goto('/'); await button(page, 'Get started').click(); await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); for (const l of ['Password', 'Confirm password']) await page.getByLabel(l, { exact: true }).fill('fictional-password'); await button(page, 'Create account').click(); },
};
const root = (id: keyof typeof PAGES) => `v6-${id === 'code' ? 'recover' : id}`;
const look = ({ w, h, size, weight, bg, radius, border, color }: Item) => ({ w, h, size, weight, bg, radius, border, color });

test.beforeEach(async ({ page }) => { await backend(page, { academy: false }); });
for (const id of Object.keys(PAGES) as (keyof typeof PAGES)[]) {
  test(`${id}: its logo, fields and buttons are drawn exactly as on Create account`, async ({ page }, info) => {
    await page.goto('/'); await button(page, 'Get started').click(); await page.mouse.move(0, 0);
    const model = await measure(page, '[data-testid=v6-account]'), part = (kind: Item['kind'], text: string) => model.find(i => i.kind === kind && i.text === text)!;
    await PAGES[id](page); await expect(page.getByTestId(root(id))).toBeVisible(); await page.mouse.move(0, 0); await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await page.screenshot({ path: info.outputPath(`${id}.png`) });
    const got = await measure(page, `[data-testid=${root(id)}]`);
    expect(got.filter(i => i.kind === 'text' && ['coach', 'plus.'].includes(i.text)).map(i => [i.x, i.y, i.size, i.color])).toEqual(model.filter(i => i.kind === 'text' && ['coach', 'plus.'].includes(i.text)).map(i => [i.x, i.y, i.size, i.color]));
    for (const f of got.filter(i => i.kind === 'field')) expect(look(f), f.text).toEqual(look(part('field', 'you@example.com')));
    const wide = got.filter(i => i.kind === 'button' && i.w > 300); expect(wide.length).toBeGreaterThan(0);
    const kinds = ['Create account', 'Sign up with Google SIMULATED'].map(t => look(part('button', t))); for (const b of wide) expect(kinds, b.text).toContainEqual(look(b));
    expect(wide.filter(b => b.bg === part('button', 'Create account').bg).length, 'one main button at most').toBe(id === 'check-email' ? 0 : 1);
  });
  for (const width of [320, 430]) test(`${id}: nothing is cut off at ${width} points wide, and buttons answer in at least 44 points`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 812 }); await PAGES[id](page); await expect(page.getByTestId(root(id))).toBeVisible();
    await page.screenshot({ path: info.outputPath(`${id}.png`), fullPage: true });
    expect(await page.evaluate(w => [...document.querySelectorAll('[data-testid^=v6-] *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && !e.closest('svg') && !e.closest('[aria-hidden=true]') && (r.right > w + 1 || r.left < -1); }).map(e => e.textContent?.slice(0, 40)), width)).toEqual([]);
    for (const b of await page.getByTestId(root(id)).getByRole('button').all()) {
      const r = await b.evaluate(el => { el.scrollIntoView({ block: 'center' }); const q = el.getBoundingClientRect(), x = q.x + q.width / 2, y = q.y + q.height / 2, hit = (px: number, py: number) => el.contains(document.elementFromPoint(px, py)); const run = (dx: number, dy: number) => { let n = 0; while (n < 200 && hit(x + dx * (n + 0.5), y + dy * (n + 0.5))) n += 0.5; return n; }; return { name: el.getAttribute('aria-label') || el.textContent, w: run(-1, 0) + run(1, 0), h: run(0, -1) + run(0, 1) }; });
      expect.soft(Math.min(r.w, r.h), `${r.name}: ${r.w} by ${r.h}`).toBeGreaterThanOrEqual(44);
    }
  });
}
test('a new password is saved, and the coach goes on to the next page', async ({ page }) => {
  await PAGES['new-password'](page); await expect(page.getByRole('heading', { name: 'Choose a new password.', exact: true })).toBeVisible();
  await page.getByLabel('New password', { exact: true }).fill('eight888'); await page.getByLabel('Confirm password', { exact: true }).fill('eight888');
  await button(page, 'Save new password').click(); await expect(page.getByTestId('v6-profile')).toBeVisible();
});
// Founder, 25 Dec 2026: the link of the e-mail ended in "This link could not be used". It opens in a new tab, so it must carry the id of its own request.
// The test follows the address the app itself asked for; earlier tests added the id by hand and could not see this.
for (const [name, start, heading] of [['a new password', 'recover', 'v6-new-password'], ['the first page after sign-up', 'check-email', 'v6-profile']] as const)
  test(`the link of the e-mail opens ${name} in a new tab of the same browser`, async ({ page, context }) => {
    await page.addInitScript(() => { const real = window.fetch; window.fetch = (input, init) => { const u = new URL(typeof input === 'string' ? input : input instanceof URL ? input.href : input.url); if (/\/(recover|signup)$/.test(u.pathname)) (window as unknown as { asked: string }).asked = u.searchParams.get('redirect_to') ?? ''; return real(input, init); }; });
    if (start === 'recover') { await PAGES.recover(page); await page.getByLabel('Email address', { exact: true }).fill('coach@example.test'); await button(page, 'Send recovery email').click(); await expect(page.getByText(/^If an account exists/)).toBeVisible(); }
    else { await PAGES['check-email'](page); await expect(page.getByTestId('v6-check-email')).toBeVisible(); }
    const link = new URL(await page.evaluate(() => (window as unknown as { asked: string }).asked)); expect(link.pathname).toBe(start === 'recover' ? '/auth/recovery' : '/auth/callback');
    link.searchParams.set('code', 'fictional-code');
    const tab = await context.newPage(); await backend(tab, { academy: false }); await tab.goto(link.href);
    await expect(tab.getByTestId(heading)).toBeVisible(); await expect(tab).not.toHaveURL(/code=|sb_flow_id/);
  });
// QA-DEF-14970 and 14972: the link's account and no other. Fictional accounts; the answers of the login service are pretended.
const OTHER = { id: '00000000-0000-0000-0000-000000000009', email: 'ravi@example.test' };
/** Every key that a new password was sent with, and the accounts the page named, in order. */
const watch = (page: Page, refuse = false) => page.addInitScript(([refuse, other]) => {
  const w = window as unknown as { keys: string[]; named: string[] }; w.keys = []; w.named = []; const real = window.fetch;
  window.fetch = async (i, o) => { const url = String((i as Request).url ?? i); if (/\/user$/.test(url) && o?.method === 'PUT') w.keys.push(new Headers(o.headers).get('authorization') ?? '');
    if (/grant_type=pkce/.test(url)) { await new Promise(d => setTimeout(d, 600)); if (refuse) return new Response(JSON.stringify({ error_code: 'flow_state_expired', msg: 'x' }), { status: 403 }); const j = await (await real(i, o)).json(); return new Response(JSON.stringify({ ...j, access_token: 'link.key.ravi', user: { ...j.user, ...other } }), { status: 200, headers: { 'Content-Type': 'application/json' } }); }
    return real(i, o); };
  setInterval(() => { const e = document.querySelector('[data-testid=v6-new-password]'), n = e && (/password of (\S+) only/.exec(e.textContent ?? '')?.[1] ?? 'nobody'); if (n && w.named.at(-1) !== n) w.named.push(n); }, 15);
}, [refuse, OTHER] as const);
const seen = (page: Page) => page.evaluate(() => { const w = window as unknown as { keys: string[]; named: string[] }; return { keys: w.keys, named: w.named }; });
test('somebody else signs in to this browser while the page of the link is open: the page and the save stay with the link', async ({ page }) => {
  await watch(page); await PAGES['new-password'](page); await expect(page.getByText('This changes the password of ravi@example.test only.')).toBeVisible();
  await page.getByLabel('New password', { exact: true }).fill('eight888');
  // What another tab does where the sign-in is shared: the stored sign-in becomes somebody else's, and this tab reads it when it is looked at again.
  await page.evaluate(() => { for (const area of [sessionStorage, localStorage]) for (const k of Object.keys(area)) { const v = area.getItem(k)!; if (v.includes('link.key.ravi')) area.setItem(k, v.replaceAll('link.key.ravi', 'other.key.asha').replaceAll('00000000-0000-0000-0000-000000000009', '00000000-0000-0000-0000-000000000001').replaceAll('ravi@example.test', 'asha@example.test')); } document.dispatchEvent(new Event('visibilitychange')); });
  await page.waitForTimeout(1000); await page.getByLabel('Confirm password', { exact: true }).fill('eight888'); await expect(page.getByLabel('New password', { exact: true })).toHaveValue('eight888');
  await button(page, 'Save new password').click(); await expect(page.getByTestId('v6-new-password')).toBeHidden(); expect(await seen(page)).toEqual({ keys: ['Bearer link.key.ravi'], named: ['ravi@example.test'] });
  await expect(page.getByText('The new password of ravi@example.test was saved. Another account is signed in here.')).toBeVisible();
});
for (const how of ['Save', 'Cancel'] as const) test(`QA-DEF-15035: the sign-in was ended in another tab while the page of the link is open: ${how} ends at the sign-in page, with true words`, async ({ page }) => {
  await watch(page); await PAGES['new-password'](page); await expect(page.getByTestId('v6-new-password')).toBeVisible(); for (const l of ['New password', 'Confirm password']) await page.getByLabel(l, { exact: true }).fill('eight888');
  await page.evaluate(() => { for (const area of [sessionStorage, localStorage]) for (const k of Object.keys(area)) if (/^sb-/.test(k) && !/code-verifier/.test(k)) area.removeItem(k); }); // all pieces of it, as a sign-out does
  await button(page, how === 'Save' ? 'Save new password' : 'Cancel').click(); await expect(page.getByTestId('v6-new-password')).toBeHidden(); await expect(button(page, 'I already have an account').or(button(page, 'Sign in')).first()).toBeVisible();
  if (how === 'Save') await expect(page.getByText('Your new password was saved. Other devices will need to sign in again.')).toBeVisible(); expect((await seen(page)).keys).toEqual(how === 'Save' ? ['Bearer link.key.ravi'] : []);
  await page.waitForTimeout(1500); await expect(page.getByText(/could not (be checked|complete)/)).toHaveCount(0); await page.reload(); await expect(button(page, 'I already have an account').or(button(page, 'Sign in')).first()).toBeVisible(); await expect(page.getByTestId('v6-new-password')).toHaveCount(0);
});
test('a refused link never asks a signed-in coach for a new password', async ({ page }) => {
  await backend(page, { academy: true }); await page.goto('/'); await button(page, 'I already have an account').click(); await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await button(page, 'Sign in').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
  await watch(page, true); await page.goto('/auth/recovery?code=used-link'); await expect(page.getByTestId('v6-today')).toBeVisible(); await page.waitForTimeout(1500); expect((await seen(page)).named).toEqual([]); await expect(page.getByTestId('v6-today')).toBeVisible();
});
