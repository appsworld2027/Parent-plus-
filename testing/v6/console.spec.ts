// The browser's console stays clean on a coach's and a parent's way through the app (QA-DEF-15043 to 15046): no error, no failed request, and whatever is asked for as a font is one.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { calls, open } from './identityFixture';

/** The development server's own words; a published app says none of them. */
const DEV = /^Require cycle|React DevTools|^Running application/;
/** The stand-in for the server refuses whatever a test gave it no answer for. That is not the app. */
const SERVER = 'https://example.supabase.co/';
function listen(page: Page) {
  const said: string[] = [], fonts: Promise<void>[] = [], families = new Set<string>();
  page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !DEV.test(m.text()) && !m.location().url.startsWith(SERVER)) said.push(m.text()); }); page.on('pageerror', e => said.push(e.message));
  page.on('response', r => {
    if (r.status() >= 400 && !r.url().startsWith(SERVER)) said.push(`${r.status()} ${r.url()}`);
    if (r.request().resourceType() === 'font') fonts.push(r.body().then(b => { families.add(/([A-Za-z]+)[_.-][^/]*$/.exec(decodeURIComponent(r.url()))?.[1] ?? r.url()); if (b.readUInt32BE(0) !== (/\.woff2(?![A-Za-z0-9])/.test(decodeURIComponent(r.url())) ? 0x774f4632 : 0x00010000)) said.push(`no font: ${r.url()}`); }));
  });
  return { clean: async () => { await Promise.all(fonts); expect([...new Set(said)]).toEqual([]); }, families };
}
const tap = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).first().click();

test('a coach: signed out, signed in, every tab and the menu', async ({ page }) => {
  const heard = listen(page); await backend(page, { academy: true, readyClass: true }); await page.goto('/'); await tap(page, 'I already have an account');
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await tap(page, 'Sign in');
  await expect(page.getByTestId('v6-today')).toBeVisible(); const bar = page.getByTestId('v6-bottombar');
  for (const tab of ['Classes', 'Students', 'Feedback', 'Home']) { await bar.getByRole('button', { name: tab, exact: true }).click(); await expect(page.getByTestId(`v6-${tab === 'Home' ? 'today' : tab.toLowerCase()}`)).toBeVisible(); }
  await tap(page, 'Menu'); await expect(page.getByTestId('v6-menu')).toBeVisible();
  await expect(page.locator('html[data-parts=here]')).toBeAttached({ timeout: 20_000 }); await page.waitForTimeout(500); // everything fetched ahead is here
  expect([...heard.families], 'only the letters of V6 (P314: no V6 screen asks for the earlier ones)').toEqual(['PlusJakartaSans']); await heard.clean();
});
for (const noLeftOffColumn of [true, false]) test(`the coach's own page, ${noLeftOffColumn ? 'before' : 'after'} candidate 202612232000: no request is refused`, async ({ page }) => {
  const heard = listen(page); await open(page, undefined, { live: true, noLeftOffColumn }); await tap(page, 'View Your Profile'); await expect(page.getByTestId('v6-page')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
  expect((await calls(page)).filter(c => c.name === 'refused')).toEqual([]); await heard.clean();
});
for (const way of ['/parent', '/auth/callback', '/auth/recovery', `/c/${'a1'.repeat(32)}`]) test(`signed out: ${way.slice(0, 20)}`, async ({ page }) => {
  const heard = listen(page); await backend(page); await page.goto(way); await expect(page.getByRole('button').first()).toBeVisible(); await page.waitForLoadState('networkidle'); await heard.clean();
});
