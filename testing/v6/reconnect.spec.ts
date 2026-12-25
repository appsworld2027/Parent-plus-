// V6-XSC-07, QA-DEF-13584: the app opened again without an answer says what waits on the phone, sends it and opens by itself once the server answers. V6 draws no such page: its own offline lines are used.
import { expect, test, type Page } from '@playwright/test';
import { rules } from './extra-rules';
import { SUBJECTS, button, people, sent, signIn, tab } from './studentsBackend';

/** No request reaches the server while `cut` stands, also over a reload; the phone itself may say it is online. */
const cuttable = async (page: Page) => { const wrap = () => { const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => { if (sessionStorage.getItem('__cut') && String(i?.url ?? i).includes('.supabase.co')) throw new TypeError('Failed to fetch'); return inner(i, o); }; }; await page.addInitScript(wrap); await page.evaluate(wrap); };
const cut = (page: Page, on: boolean) => page.evaluate(on => { if (on) sessionStorage.setItem('__cut', '1'); else sessionStorage.removeItem('__cut'); }, on);
const WAITS = /^⏳ Not saved yet\. (Keep this page open: it’s|It’s kept on this phone and) tried again by itself\.$/;
const stuck = async (page: Page, names?: string) => {
  await signIn(page, SUBJECTS[0], { data: people(SUBJECTS[0], { students: [], enrolments: [] }) }); await cuttable(page); await tab(page, 'Students'); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
  if (names) { await button(page, /^(\+ )?Add students$/).click(); await cut(page, true); await page.getByLabel('Student names', { exact: true }).fill(names); await button(page, 'Add these students').click(); await expect(page.getByText(/^Not saved yet\./)).toBeVisible(); } else await cut(page, true);
  await page.reload(); await expect(page.getByTestId('v6-reconnect')).toBeVisible({ timeout: 25_000 });
};
const saved = (page: Page) => sent(page, 'save_student_profile').then(a => a.map(([, b]) => b.student_name));

test('names wait: the page says so; when the server answers they are sent once and the app opens, without a tap', async ({ page }, info) => {
  await stuck(page, 'Aarav\nMira'); await expect(page.getByTestId('v6-offline')).toHaveText(WAITS); await rules(page, '[data-testid=v6-reconnect]', { shot: w => info.outputPath(`waits-${w}.png`) });
  await cut(page, false); await page.evaluate(() => { window.dispatchEvent(new Event('online')); }); await expect(page.getByTestId('v6-today')).toBeVisible({ timeout: 15_000 }); await expect.poll(() => saved(page)).toEqual(['Aarav', 'Mira']);
});
test('nothing waits: no such line; the app still opens by itself, also when the phone never said it was offline', async ({ page }) => {
  await stuck(page); await expect(page.getByTestId('v6-offline')).toHaveCount(0); await cut(page, false); await expect(page.getByTestId('v6-today')).toBeVisible({ timeout: 40_000 });
});
