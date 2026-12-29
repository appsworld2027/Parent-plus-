// V6.6-CHG-32, V6-R-75 and line 14 of section 12: Record in the middle of the bar on every screen that has the bar; the bar and the main button never cover each other, also at 200 percent text;
// the keyboard and a screen reader reach it; reduced motion stops the ring; the first page of Record anything opens over the screen and closes with Back, Escape and the cross.
import { expect, test, type Page } from '@playwright/test';
import { goTo } from './memoryFixture';
import { SUBJECTS, button, openToday } from './w6-support';

const NAME = 'Record anything: audio, video, photo, file or words', record = (page: Page) => page.getByTestId('v6-record'), sheet = (page: Page) => page.getByTestId('v6-record-sheet');
const box = async (l: ReturnType<Page['getByTestId']>) => (await l.boundingBox())!;
type Box = { x: number; y: number; width: number; height: number };
const cross = (a: Box, b: Box) => Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 0.5 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 0.5;
const twice = (page: Page) => page.evaluate(() => { const all = [...document.querySelectorAll<HTMLElement>('body *')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent!.trim())).map(e => { const s = getComputedStyle(e); return [e, parseFloat(s.fontSize), parseFloat(s.lineHeight)] as const; });
  for (const [e, f, l] of all) { e.style.setProperty('font-size', `${f * 2}px`, 'important'); if (l) e.style.setProperty('line-height', `${l * 2}px`, 'important'); } });

for (const width of [320, 360, 390, 430]) for (const big of [false, true]) test(`${width} wide${big ? ', 200 percent text' : ''}: Record is in the middle and covers no tab and no main button`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await openToday(page, SUBJECTS[0]);
  for (const to of ['today', 'classes', 'students', 'feedback'] as const) {
    if (to !== 'today') await page.getByTestId('v6-bottombar').getByRole('button', { name: new RegExp(`^${to}$`, 'i') }).click(); await expect(page.getByTestId(`v6-${to}`)).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
    if (big) { await twice(page); await page.waitForTimeout(300); }
    const mine = await box(record(page)), bar = await box(page.getByTestId('v6-bottombar')); expect(Math.abs(mine.x + mine.width / 2 - width / 2)).toBeLessThan(1.5); expect(mine.y + mine.height).toBeLessThanOrEqual(bar.y + bar.height);
    for (const t of await page.getByTestId('v6-bottombar').getByRole('button').all()) if (await t.getAttribute('data-testid') !== 'v6-record') expect(cross(mine, (await t.boundingBox())!), `${to}: ${await t.innerText()}`).toBe(false);
    const dock = page.getByTestId('v6-dock').getByRole('button'); for (const b of await dock.all()) expect(cross(mine, (await b.boundingBox())!), `${to}: the main button`).toBe(false);
    // What stands last on the page can be scrolled clear of the button.
    await page.getByTestId('v6-body').last().evaluate(e => { e.scrollTop = e.scrollHeight; }); for (const b of await page.getByTestId('v6-body').last().getByRole('button').all()) { const at = await b.boundingBox(); if (at && at.y + at.height <= bar.y) expect(cross(mine, at), `${to}: ${(await b.innerText()).slice(0, 40)}`).toBe(false); }
  }
});
test('Record opens its sheet over the screen; the cross, Escape and Back close it and the coach is where they were', async ({ page }) => {
  await openToday(page, SUBJECTS[0]); await button(page, 'Menu').click(); await expect(page.getByTestId('v6-menu')).toBeVisible();
  await expect(page.getByRole('button', { name: NAME, exact: true })).toHaveCount(1);
  for (const close of [() => button(page, 'Close').click(), () => page.keyboard.press('Escape'), () => page.goBack()]) {
    await record(page).focus(); await page.keyboard.press('Enter'); await expect(sheet(page)).toBeVisible(); await expect(page.getByRole('dialog', { name: 'Record anything' })).toBeVisible(); await expect(page.locator('[aria-current=step]')).toHaveText('Capture');
    await close(); await expect(sheet(page)).toHaveCount(0); await expect(page.getByTestId('v6-menu')).toBeVisible();
  }
});
for (const reduced of [true, false]) test(`the ring ${reduced ? 'stands still with reduced motion' : 'turns once in five seconds'}`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: reduced ? 'reduce' : 'no-preference' }); await openToday(page, SUBJECTS[0]);
  expect(await record(page).locator('[data-v6ring=face]').evaluate(e => { const s = getComputedStyle(e); return [s.animationName, s.animationDuration]; })).toEqual(reduced ? ['none', '0s'] : ['v6-ring', '5s']);
});
test('a double click on Record opens the sheet and leaves it open', async ({ page }) => {
  await openToday(page, SUBJECTS[0]); await record(page).dblclick(); await page.waitForTimeout(700); await expect(sheet(page)).toBeVisible(); await button(page, 'Close').click(); await expect(sheet(page)).toHaveCount(0);
});

test('the words get large and small again: the bar goes to two lines and back to one, in the same order', async ({ page }) => {
  await openToday(page, SUBJECTS[0]); const high = async () => (await box(page.getByTestId('v6-bottombar'))).height, order = () => page.getByTestId('v6-bottombar').getByRole('button').allInnerTexts(), one = await high(), names = await order();
  const large = await page.addStyleTag({ content: '[data-testid=v6-bottombar] div[dir=auto]{font-size:22px!important;line-height:31px!important}' }); await expect.poll(high).toBeGreaterThan(one + 40); expect(await order()).toEqual(names);
  // The browser breaks the line first and the bar folds a moment later: until then Record stands 49 points off (seen on a machine slowed 20 times, 8 of 8, and each time it came to the middle and stayed).
  await expect.poll(async () => { const mine = await box(record(page)); return Math.abs(mine.x + mine.width / 2 - 195); }).toBeLessThan(1.5); await large.evaluate(e => (e as Element).remove()); await expect.poll(high).toBeCloseTo(one, 0);
});

// QA-DEF-15030: with a phone's own text size the words are large BEFORE a screen opens. The bar broke its line by itself and never folded: Record stood 49 points beside the middle at 390 and 113 at 320 on the pages behind the tabs.
for (const width of [390, 320]) test(`${width} wide, large words from the start: Record comes to the middle and stays, on every tab and on the pages behind them`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const s = document.createElement('style'); s.textContent = '[data-testid=v6-bottombar] div[dir=auto]{font-size:22px!important;line-height:31px!important}'; document.head.append(s); }));
  // Four looks in a row, 100 ms apart: on the way there it may stand in the middle for one moment.
  const off = () => page.evaluate(async () => { let most = 0; for (let i = 0; i < 4; i++) { const r = [...document.querySelectorAll('[data-testid=v6-record]')].at(-1)?.getBoundingClientRect(); most = Math.max(most, r ? Math.abs(r.left + r.width / 2 - innerWidth / 2) : 999); await new Promise(f => setTimeout(f, 100)); } return Math.round(most); });
  const wrong: string[] = [], see = async (to: string) => { await expect(page.getByTestId(`v6-${to}`)).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await expect.poll(off, { timeout: 3000 }).toBeLessThan(2).catch(async () => { wrong.push(`${to}: ${await off()}`); }); }, tab = (name: string) => page.getByTestId('v6-bottombar').getByRole('button', { name, exact: true }).click();
  await openToday(page, SUBJECTS[0]); await see('today'); await tab('Classes'); await see('classes'); await tab('Students'); await see('students'); await page.getByTestId('v6-students').getByRole('button', { name: /Aarav/ }).first().click(); await see('student');
  await button(page, 'Back').click(); await see('students'); await button(page, 'Menu').click(); await see('menu');
  for (const [to, params] of [['teach', {}], ['cancel', { session: 's0210' }], ['roadmap', {}], ['student', { id: 'k0' }], ['observe', {}], ['glance', {}]] as const) { await goTo(page, to, params as Record<string, string>); await see(to); }
  // Still larger while the screen is open: folded and broken by itself the bar is equally high, so no size changes and nothing would say that it has to fold again.
  await page.addStyleTag({ content: '[data-testid=v6-bottombar] div[dir=auto]{font-size:26px!important;line-height:37px!important}' }); await see('glance');
  expect(wrong).toEqual([]);
});
