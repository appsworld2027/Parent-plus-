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
