// QA-DEF-15030, repaired by P439 on fix/small-faults-1 (the permanent test is in testing/v6/record-bar.spec.ts): the words are large BEFORE a screen opens, as with a phone's own text size. FAILED on de4efbafc: the bar wraps by itself and never folds, so Record stands beside the middle.
// The repo's own test (record-bar.spec.ts) enlarges the words after the screen has opened, and there the bar folds.
import { expect, test, type Page } from '@playwright/test';
import { goTo } from '../memoryFixture';
import { SUBJECTS, openToday, say, shot } from './kit';

const off = (page: Page) => page.evaluate(() => { const r = [...document.querySelectorAll('[data-testid=v6-record]')].at(-1)!.getBoundingClientRect(), b = [...document.querySelectorAll('[data-testid=v6-bottombar]')].at(-1)!.getBoundingClientRect(); return { off: Math.round(Math.abs(r.left + r.width / 2 - innerWidth / 2)), high: Math.round(b.height) }; });
for (const width of [390, 320]) test(`${width} wide, large words from the start: Record is in the middle on every tab and on the pages behind them`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '[data-testid=v6-bottombar] div[dir=auto]{font-size:22px!important;line-height:31px!important}'; document.head.append(s); }));
  await openToday(page, SUBJECTS[0]); const got: Record<string, unknown> = {}, wrong: string[] = [];
  const see = async (to: string) => { await page.waitForTimeout(2500); const at = await off(page); got[`${Object.keys(got).length} ${to}`] = at; if (at.off > 1) { wrong.push(to); await shot(page, `large-${width}-${to}`); } }, tab = (name: string) => page.getByTestId('v6-bottombar').getByRole('button', { name, exact: true }).click();
  await see('Home'); await tab('Classes'); await see('Classes'); await tab('Students'); await see('Students'); await page.getByTestId('v6-students').getByRole('button', { name: /Aarav/ }).first().click(); await expect(page.getByTestId('v6-student')).toBeVisible(); await see('a student');
  await page.getByRole('button', { name: 'Back', exact: true }).click(); await see('Students again'); await page.getByRole('button', { name: 'Menu', exact: true }).click(); await expect(page.getByTestId('v6-menu')).toBeVisible(); await see('Menu');
  for (const [to, params] of [['teach', {}], ['cancel', { session: 's0210' }], ['roadmap', {}], ['student', { id: 'k0' }], ['observe', {}], ['glance', {}]] as const) { await goTo(page, to, params as Record<string, string>); await see(to); }
  say('R-75', `${width}: opened with large words, 3 seconds later`, got); expect(wrong).toEqual([]);
});
