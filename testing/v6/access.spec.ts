// What a person with a screen reader or a keyboard meets when the screen changes (P280: QA-DEF-13322, 13323, 13364, 13367). Nothing here is seen: the look is compared elsewhere.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import * as W6 from './w6-support';
import * as ST from './studentsBackend';
import * as WK from './week-support';
import * as INV from './invitedBackend';
import * as CL from './classesFixture';
import * as LOOK from './lookFixture';
import * as PAR from './parent-support';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, ...(typeof name === 'string' ? { exact: true } : {}) });
/** What has the focus: its role and its name. */
const focus = (page: Page) => page.evaluate(() => { const e = document.activeElement; return !e || e === document.body ? 'nothing' : `${e.getAttribute('role') ?? e.tagName.toLowerCase()}: ${e.getAttribute('aria-label') ?? e.textContent}`; });
const headings = (page: Page) => page.evaluate(() => [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(e => !e.closest('[aria-hidden=true]')).map(e => `${e.tagName[1]} ${e.getAttribute('aria-label') ?? e.textContent}`));
/** The screen is a named place: the only main part, with the focus, and with one heading of level 1. `title`: its kind, in the page title. */
async function announced(page: Page, name: string, heading = name, title = name) {
  await expect.poll(() => focus(page)).toBe(`main: ${name}`); await expect(page).toHaveTitle(`${title} · Coach Plus`); await expect(page.getByRole('main')).toHaveCount(1);
  await expect.poll(async () => (await headings(page)).filter(h => h.startsWith('1 '))).toEqual([`1 ${heading}`]); // the place is named at once, its heading comes with what is being read
}

test('a screen change moves the focus to the new screen, says its name and gives the page its title', async ({ page }) => {
  await W6.openToday(page); await announced(page, 'Today');
  await button(page, 'Menu').focus(); await page.keyboard.press('Enter'); await expect(page.getByTestId('v6-menu')).toBeVisible(); await announced(page, 'Menu', 'Ananya');
  await page.keyboard.press('Tab'); expect(await focus(page)).toBe('button: Back'); // the next control is the first one of the new screen
  await page.keyboard.press('Enter'); await announced(page, 'Today');
  for (const tab of ['Classes', 'Students', 'Feedback']) { await page.getByTestId('v6-bottombar').getByRole('button', { name: tab }).click(); await announced(page, tab); }
});
/** Every title the page has had since it opened: the browser's history keeps each one, also after sign-out. */
const keepTitles = (page: Page) => page.addInitScript(() => { const own = Object.getOwnPropertyDescriptor(Document.prototype, 'title')!, all: string[] = []; (window as any).__titles = all; Object.defineProperty(document, 'title', { configurable: true, get: () => own.get!.call(document), set: v => { all.push(String(v)); own.set!.call(document, v); } }); });
const titles = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).__titles);
test('no page title ever holds the name of a child, a parent, a class or the coach; the screen reader still hears it', async ({ page }) => {
  await keepTitles(page); await page.emulateMedia({ reducedMotion: 'reduce' }); const data = ST.people(ST.SUBJECTS[0]); (data.batches as { name: string }[])[0].name = 'Mira and Kabir'; (data.families as { status: string }[]).forEach(f => { f.status = 'connected'; });
  await ST.signIn(page, ST.SUBJECTS[0], { data }); await ST.tab(page, 'Students'); await page.getByText('Aarav', { exact: true }).click(); await expect.poll(() => focus(page)).toBe('main: Aarav');
  await ST.tab(page, 'Feedback'); await button(page, 'Aarav').click(); await button(page, 'Steady').click(); await button(page, 'Preview message').click(); await expect(page.getByTestId('v6-review')).toBeVisible();
  await button(page, 'Approve and send').click(); await expect(page.getByTestId('v6-sent')).toBeVisible(); await page.getByText('Parent Plus view', { exact: true }).click(); await expect(page.getByTestId('v6-par_update')).toBeVisible();
  await page.getByTestId('v6-bottombar').getByRole('button', { name: 'Classes' }).click(); await expect(page.getByTestId('v6-classes')).toBeVisible(); await button(page, 'Menu').click(); await expect(page.getByTestId('v6-menu')).toBeVisible(); await expect.poll(async () => (await titles(page)).at(-1)).toBe('Menu · Coach Plus');
  const all = await titles(page); expect(all.length).toBeGreaterThan(6); expect(all.filter(t => /Aarav|Mira|Kabir|Diya|Rohan|Ananya/.test(t))).toEqual([]);
});
test('a class screen names the class for the screen reader only', async ({ page }) => {
  await keepTitles(page); await CL.open(page, {}); await CL.toClass(page); await expect.poll(() => focus(page)).toMatch(/^main: Beginners/); expect((await titles(page)).filter(t => /Beginners|Ananya/.test(t))).toEqual([]);
});
test('Building: no title holds the coach\u2019s name', async ({ page }) => {
  await keepTitles(page); await WK.toReview(page, WK.SUBJECTS[0]); await button(page, 'Confirm my week').click(); await expect(page.getByTestId('v6-build')).toBeVisible(); await expect.poll(() => focus(page)).toBe('main: Building your coaching space'); await expect(page.getByText('One moment, Ananya.', { exact: true })).toBeVisible(); expect((await titles(page)).filter(t => /Ananya/.test(t))).toEqual([]);
});
test('the focus is not taken from someone who is already typing when the title changes', async ({ page }) => {
  await ST.signIn(page); await ST.tab(page, 'Feedback'); const topic = page.getByLabel('Topic covered', { exact: true });
  await topic.fill('Circles'); await page.waitForTimeout(400); await expect(topic).toBeFocused();
});
test('the area that takes the focus shows no ring, and the first control after it does', async ({ page }) => {
  await W6.openToday(page); await announced(page, 'Today'); await button(page, 'Menu').focus(); await page.keyboard.press('Enter'); await announced(page, 'Menu', 'Ananya');
  const ring = () => page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle); expect(await ring()).toBe('none'); await page.keyboard.press('Tab'); expect(await ring()).toBe('solid');
});
test('screens without a bar: Building, the page snapshot, Sent', async ({ page }) => {
  await WK.toReview(page, WK.SUBJECTS[0]); await announced(page, 'Your week'); await button(page, 'Confirm my week').click();
  await expect(page.getByTestId('v6-build')).toBeVisible(); await expect.poll(async () => (await headings(page)).filter(h => h.startsWith('1 ')).length).toBe(1); await expect.poll(() => focus(page)).toMatch(/^main: \S/);
  await button(page, /profile is ready/).click({ timeout: 20_000 }); await announced(page, 'Your coaching page is ready');
});
test('a screen that could not load is named so, and has its own name again after Try again', async ({ page }) => {
  await ST.signIn(page); await page.evaluate(() => { (window as any).__broken = ['students']; }); await ST.tab(page, 'Students'); await announced(page, 'Something went wrong', 'Something went wrong', 'Students');
  await page.evaluate(() => { (window as any).__broken = []; }); await button(page, 'Try again').click(); await announced(page, 'Students');
});
test('while a screen loads it is named by its kind, never by the screen before', async ({ page }) => {
  await W6.openToday(page); await page.evaluate(() => { const w = window as any, inner = w.fetch; w.__said = []; new MutationObserver(() => { const m = document.querySelector('[role=main]'); if (m) w.__said.push(`${m.closest('[data-testid]')?.getAttribute('data-testid')}: ${m.getAttribute('aria-label')}`); }).observe(document.body, { subtree: true, attributes: true, childList: true, attributeFilter: ['aria-label', 'data-testid'] });
    w.fetch = async (i: any, n: any) => { if (String(i?.url ?? i).includes('.supabase.co')) await new Promise(r => { w.__go = r; setTimeout(r, 1500); }); return inner(i, n); }; });
  await button(page, 'Menu').click(); await button(page, /Fees/).click(); await expect(page.getByTestId('v6-loading')).toBeVisible(); await expect.poll(() => focus(page)).toBe('main: Fees');
  await expect(page.getByTestId('v6-loading')).toHaveCount(0, { timeout: 15_000 }); await expect.poll(() => focus(page)).toBe('main: Fees');
  expect(((await page.evaluate(() => (window as any).__said)) as string[]).filter(s => s.startsWith('v6-fees: ') && s !== 'v6-fees: Fees' && s !== 'v6-fees: null')).toEqual([]);
});
test('Make it yours is named by its own title', async ({ page }) => {
  const s = LOOK.SUBJECTS[0]; await LOOK.signIn(page, LOOK.account(s[0], s[2])); await LOOK.openPersonalise(page); await announced(page, 'Make it yours');
});
test('Sent is named by its own title', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await ST.sendOne(page); await expect.poll(async () => (await headings(page)).filter(h => h.startsWith('1 ')).length).toBe(1); await expect.poll(() => focus(page)).toMatch(/^main: \S/);
});
test('parts of a screen are headings of level 2, under the one that names it', async ({ page }) => {
  await W6.openToday(page); await expect.poll(async () => (await headings(page)).length).toBeGreaterThan(1); const all = await headings(page); expect(all[0]).toBe('1 Today'); expect(all.slice(1).every(h => h.startsWith('2 '))).toBe(true); expect(all.length).toBeGreaterThan(1);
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
  await backend(page, { academy: false }); await INV.signIn(page, '/'); await expect(page.getByTestId('v6-profile')).toBeVisible(); await announced(page, 'Your profile');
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
test('Sign in and Academy have titles of their own (QA-DEF-13533)', async ({ page }) => {
  await backend(page, { academy: true }); await page.goto('/'); await button(page, 'I already have an account').click(); await expect(page).toHaveTitle('Sign in · Coach Plus');
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await button(page, 'Sign in').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
  await button(page, 'Menu').click(); await button(page, /🏫 Academy/).click(); await expect(page.getByTestId('v6-academy')).toBeVisible(); await expect(page).toHaveTitle('Academy · Coach Plus');
});
