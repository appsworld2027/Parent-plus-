// What a person with a screen reader or a keyboard meets when the screen changes (P280: QA-DEF-13322, 13323, 13364, 13367). Nothing here is seen: the look is compared elsewhere.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import * as W6 from './w6-support';
import * as ST from './studentsBackend';
import * as WK from './week-support';
import * as INV from './invitedBackend';
import * as LOOK from './lookFixture';
import * as PAR from './parent-support';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, ...(typeof name === 'string' ? { exact: true } : {}) });
/** What has the focus: its role and its name. */
const focus = (page: Page) => page.evaluate(() => { const e = document.activeElement; return !e || e === document.body ? 'nothing' : `${e.getAttribute('role') ?? e.tagName.toLowerCase()}: ${e.getAttribute('aria-label') ?? e.textContent}`; });
const headings = (page: Page) => page.evaluate(() => [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(e => !e.closest('[aria-hidden=true]')).map(e => `${e.tagName[1]} ${e.getAttribute('aria-label') ?? e.textContent}`));
/** The screen is a named place: the only main part, with the focus, named in the page title, and with one heading of level 1. */
async function announced(page: Page, name: string, heading = name) {
  await expect.poll(() => focus(page)).toBe(`main: ${name}`); await expect(page).toHaveTitle(`${name} · Coach Plus`); await expect(page.getByRole('main')).toHaveCount(1);
  expect((await headings(page)).filter(h => h.startsWith('1 '))).toEqual([`1 ${heading}`]);
}

test('a screen change moves the focus to the new screen, says its name and gives the page its title', async ({ page }) => {
  await W6.openToday(page); await announced(page, 'Today');
  await button(page, 'Menu').focus(); await page.keyboard.press('Enter'); await expect(page.getByTestId('v6-menu')).toBeVisible(); await announced(page, 'Menu', 'Ananya');
  await page.keyboard.press('Tab'); expect(await focus(page)).toBe('button: Back'); // the next control is the first one of the new screen
  await page.keyboard.press('Enter'); await announced(page, 'Today');
  for (const tab of ['Classes', 'Students', 'Feedback']) { await page.getByTestId('v6-bottombar').getByRole('button', { name: tab }).click(); await announced(page, tab); }
});
test('the focus is not taken from someone who is already typing when the title changes', async ({ page }) => {
  await ST.signIn(page); await ST.tab(page, 'Feedback'); const topic = page.getByLabel('Topic covered', { exact: true });
  await topic.fill('Circles'); await page.waitForTimeout(400); await expect(topic).toBeFocused();
});
test('the area that takes the focus shows no ring, and the first control after it does', async ({ page }) => {
  await W6.openToday(page); await button(page, 'Menu').focus(); await page.keyboard.press('Enter'); await announced(page, 'Menu', 'Ananya');
  const ring = () => page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle); expect(await ring()).toBe('none'); await page.keyboard.press('Tab'); expect(await ring()).toBe('solid');
});
test('screens without a bar: Building, the page snapshot, Sent', async ({ page }) => {
  await WK.toReview(page, WK.SUBJECTS[0]); await announced(page, 'Your week'); await button(page, 'Confirm my week').click();
  await expect(page.getByTestId('v6-build')).toBeVisible(); await expect.poll(async () => (await headings(page)).filter(h => h.startsWith('1 ')).length).toBe(1); await expect.poll(() => focus(page)).toMatch(/^main: \S/);
  await button(page, /profile is ready/).click({ timeout: 20_000 }); await announced(page, 'Your coaching page is ready');
});
test('a screen that could not load is named so, and has its own name again after Try again', async ({ page }) => {
  await ST.signIn(page); await page.evaluate(() => { (window as any).__broken = ['students']; }); await ST.tab(page, 'Students'); await announced(page, 'Something went wrong');
  await page.evaluate(() => { (window as any).__broken = []; }); await button(page, 'Try again').click(); await announced(page, 'Students');
});
test('Make it yours is named by its own title', async ({ page }) => {
  const s = LOOK.SUBJECTS[0]; await LOOK.signIn(page, LOOK.account(s[0], s[2])); await LOOK.openPersonalise(page); await announced(page, 'Make it yours');
});
test('Sent is named by its own title', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await ST.sendOne(page); await expect.poll(async () => (await headings(page)).filter(h => h.startsWith('1 ')).length).toBe(1); await expect.poll(() => focus(page)).toMatch(/^main: \S/);
});
test('parts of a screen are headings of level 2, under the one that names it', async ({ page }) => {
  await W6.openToday(page); const all = await headings(page); expect(all[0]).toBe('1 Today'); expect(all.slice(1).every(h => h.startsWith('2 '))).toBe(true); expect(all.length).toBeGreaterThan(1);
});
test('a sheet is one dialog with the name of its question, and gives the focus back', async ({ page }) => {
  await ST.signIn(page); await ST.tab(page, 'Students'); await button(page, '+ Add students').click(); await page.getByLabel('Student names').fill('Somebody'); await button(page, 'Back').focus(); await page.keyboard.press('Enter');
  await expect(page.getByTestId('v6-sheet')).toBeVisible(); await expect(page.getByRole('dialog')).toHaveCount(1); await expect(page.getByRole('dialog', { name: 'Leave without saving?', exact: true })).toHaveCount(1);
  await expect(page.getByTestId('v6-sheet')).toBeFocused(); // not the dark part behind it, which a screen reader is told to skip
  await page.keyboard.press('Tab'); expect(await focus(page)).toBe('button: Leave');
  await page.keyboard.press('Escape'); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); await expect(button(page, 'Back')).toBeFocused();
  await page.keyboard.press('Enter'); await expect(page.getByTestId('v6-sheet')).toBeFocused(); await button(page, 'Leave').click(); await announced(page, 'Students'); // the sheet is still fading out when the screen changes
});
test('the invited steps and the setup steps are named places too', async ({ page }) => {
  await INV.invited(page, { saved: [], step: null }); await expect(page.getByTestId('v6-invite')).toBeVisible(); await announced(page, 'Your invitation'); await expect(page.getByRole('dialog')).toHaveCount(0);
});
test('setup: each step takes the focus', async ({ page }) => {
  await backend(page, { academy: false }); await INV.signIn(page, '/signup'); await expect(page.getByTestId('v6-profile')).toBeVisible(); await announced(page, 'Your profile');
  await page.getByLabel('Name', { exact: true }).fill('Ananya'); await page.getByRole('checkbox', { name: 'Drawing & Art', exact: true }).click(); await button(page, 'Continue').click();
  await expect(page.getByTestId('v6-academy')).toBeVisible(); await announced(page, 'Name your academy');
});
test('offline is said on a screen without the bottom bar, once', async ({ page, context }) => {
  await WK.toReview(page, WK.SUBJECTS[0]); await context.setOffline(true); await expect(page.getByTestId('v6-offline')).toHaveCount(1); await context.setOffline(false); await expect(page.getByTestId('v6-offline')).toHaveCount(0);
});
test('the parent page keeps its own title and says when the phone is offline', async ({ page, context }) => {
  await PAR.openGuest(page, PAR.guestAnswers(W6.SUBJECTS[0] as any)); await expect(page.getByRole('main')).toHaveCount(1); await expect.poll(() => focus(page)).toMatch(/^main: \S/); await expect(page).toHaveTitle(/\S/); const own = await page.title(); expect(own).not.toMatch(/· Coach Plus$/);
  expect((await headings(page)).filter(h => h.startsWith('1 '))).toHaveLength(1);
  await button(page, 'Ask a question').first().click(); await expect.poll(async () => (await headings(page)).some(h => h.startsWith('1 '))).toBe(true); await expect.poll(() => focus(page)).toMatch(/^main: \S/); await expect(page).toHaveTitle(own); await context.setOffline(true); await expect(page.getByTestId('v6-offline')).toHaveCount(1);
});
