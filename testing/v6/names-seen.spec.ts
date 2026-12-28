// QA-DEF-504: who speaks to the phone says what stands on a button. So the name of a control holds the words that can be seen on it, in their order; a picture letter that only decorates is no word. Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { parentBackend } from '../../e2e/support/parentBackend';
import * as classes from './classesFixture';
import * as ST from './studentsBackend';
import { SCREENS, reached } from './w7/a11y-kit';

/** Every control with a name of its own that leaves out words standing on it. */
const lacking = (page: Page) => page.evaluate(() => {
  const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  const words = (e: Element): string => [...e.childNodes].map(n => (n.nodeType === Node.TEXT_NODE ? n.textContent ?? '' : n instanceof HTMLElement && n.getAttribute('aria-hidden') !== 'true' && getComputedStyle(n).display !== 'none' ? words(n) : '')).join(' ');
  return [...document.querySelectorAll('[role=button][aria-label],[role=tab][aria-label],[role=link][aria-label],button[aria-label],a[aria-label]')].filter(e => !e.closest('[aria-hidden=true]') && e.getClientRects().length)
    .map(e => ({ name: e.getAttribute('aria-label')!, seen: words(e).replace(/\s+/g, ' ').trim() })).filter(x => !` ${plain(x.name)} `.includes(` ${plain(x.seen)} `) && plain(x.seen));
});
test('coach, Today: the band of the next class says its day, its hour and what it opens', async ({ page }) => {
  await classes.open(page); const band = page.getByRole('button', { name: /^Next class, in .+ s, Mon, 4 – 5 PM.*, open plan$/ });
  await expect(band).toBeVisible(); expect(await lacking(page)).toEqual([]);
  await band.click(); await expect(page.getByTestId('v6-plan')).toBeVisible();
});
// P336 found the rest of it on screens nobody had asked before, so every screen of V6 is asked.
for (const [n, id, open] of SCREENS) if (id !== 'verify') test(`screen ${n} ${id}: every name holds the words on its control`, async ({ page }) => {
  await open(page, {}); await reached(page, id); expect(await lacking(page)).toEqual([]);
});
test('a control made wrong on purpose is found', async ({ page }) => {
  await page.goto('/'); await reached(page, 'welcome'); await page.evaluate(() => { const b = document.body.appendChild(document.createElement('button')); b.textContent = 'Send now'; b.setAttribute('aria-label', 'Something else'); });
  expect(await lacking(page)).toEqual([{ name: 'Something else', seen: 'Send now' }]);
});
test('a child whose family is connected: the card is named by its words and opens the messages', async ({ page }) => {
  const who = ST.SUBJECTS[0], data = ST.people(who, {}); data.families = [{ student_id: ST.KID(0), student_name: who.kids[0], status: 'connected', link_id: 'l1', held_count: 0 }]; await ST.signIn(page, who, { data }); await ST.tab(page, 'Students'); await page.getByText(who.kids[0], { exact: true }).click(); await reached(page, 'student');
  await page.getByRole('button', { name: 'Next steps', exact: true }).click(); await expect(page.getByRole('button', { name: /Messages with/ })).toBeVisible(); expect(await lacking(page)).toEqual([]);
});
test('parent app: Home, Week, Together and Explore', async ({ page }) => {
  await parentBackend(page); await page.goto('/parent'); await page.getByLabel('Email address', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('FictionalParentPassword123'); await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.getByLabel('Your parent name', { exact: true }).fill('Fictional Parent'); await page.getByLabel('Family name', { exact: true }).fill('Fictional Family'); await page.getByRole('button', { name: 'Create my family space', exact: true }).click();
  await page.getByRole('button', { name: 'Add my first child', exact: true }).click(); await page.getByLabel('Child name', { exact: true }).fill('Ria'); await page.getByRole('button', { name: /Save child|Add child|Save/ }).last().click(); await expect(page.getByRole('tab', { name: 'Choose child Ria', exact: true })).toBeVisible();
  for (const tab of ['Home', 'Week', 'Together', 'Explore']) { await page.getByRole('tab', { name: `Parent ${tab}`, exact: true }).click(); expect(await lacking(page), tab).toEqual([]); }
});
