// V6-SCR-08 Your page is ready, compared with the locked prototype, and its rules. V6-ACT-61, V6-R-13, V6-R-14.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { loadPack } from '../../src/curriculum';
import { DRAFT_NOTICE_EN, agesOfClass } from '../../src/curriculum';
import { fourWeeks } from '../../src/v6/classes/month';
import { SAMPLE, SUBJECTS, atStepThree, button, compare, fillWeek, fixtures, protoScreen, toReview, type Subject } from './week-support';

/** The founder's words of 16 Dec stand under a sport coach's page (QA-DEF-13411); V6 has no such line. */
const noticed = (v6: Page, who: Subject) => v6.evaluate(words => { if (words) document.querySelector('#p1 .pvw')!.insertAdjacentHTML('afterend', `<div class="banner" style="margin:0 0 14px">${words}</div>`); }, ['gym', 'gymnastics', 'football'].includes(who.id) ? DRAFT_NOTICE_EN : '');
async function toReady(page: Page, who: Subject = SUBJECTS[0]) {
  await toReview(page, who); await button(page, 'Confirm my week').click();
  await button(page, 'Your profile is ready →').click({ timeout: 15000 }); await expect(page.getByTestId('v6-profprev')).toBeVisible();
}
for (const who of SUBJECTS) test(`${who.id}: matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toReady(page, who);
  const v6 = await protoScreen(browser, who, 'profprev');
  // The address is the app's own (a draft has no page name yet), and setup asks no coach where they teach, so nobody is called a studio (QA-DEF-13441).
  await v6.evaluate(host => {
    document.querySelector('#p1 .brw span')!.textContent = `${host}/c/…`;
    const where = document.querySelectorAll('#p1 .facts div')[1]; where.childNodes[0].textContent = '📍'; where.childNodes[2].textContent = '';
  }, new URL(page.url()).host);
  await noticed(v6, who);
  expect(await compare(page, v6, 'v6-profprev', n => info.outputPath(n))).toEqual([]);
});
// The sample coaches have names of six letters or fewer. V6 keeps a longer one beside the picture, up to the WhatsApp sign (review of #788).
for (const coach of ['Lakshmi', 'Priyanka']) test(`Coach ${coach}: the WhatsApp card matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); const who = { ...SUBJECTS[0], coach } as unknown as Subject; await toReady(page, who);
  const v6 = await protoScreen(browser, who, 'profprev', `E().coach='${coach}';`);
  await v6.evaluate(host => { document.querySelector('#p1 .brw span')!.textContent = `${host}/c/…`; document.querySelectorAll('#p1 .facts div')[1].childNodes[2].textContent = ''; }, new URL(page.url()).host);
  expect(await compare(page, v6, 'v6-profprev', n => info.outputPath(n))).toEqual([]);
});
test('a name too long for its place ends in “…” before the WhatsApp sign, as in V6.5, and is read out whole', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await toReady(page, { ...SUBJECTS[0], coach: 'Venkataraman' } as unknown as Subject);
  const card = button(page, /, Business profile, One tap to enquire\. WhatsApp profile link$/), name = card.getByText('Coach Venkataraman', { exact: true }), a = (await name.boundingBox())!, b = (await card.getByRole('img', { name: 'Share on WhatsApp' }).boundingBox())!;
  expect(a.x + a.width).toBeLessThanOrEqual(b.x); expect(a.height).toBeLessThan(22); expect(await name.evaluate(e => getComputedStyle(e).textOverflow)).toBe('ellipsis');
});
// The other three tabs. The first draft compared only the tab that opens, so white words on the cream paper of the second went unseen (P280).
for (const who of SUBJECTS) for (const [n, tab] of [[1, 'Programme'], [2, 'Batches'], [3, 'FAQ']] as const) test(`${who.id}: tab ${tab} matches V6`, async ({ page, browser }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await toReady(page, who); await button(page, tab).click();
  const v6 = await protoScreen(browser, who, 'profprev', `ptab=${n};`);
  if (n === 1) await v6.evaluate(({ title, weeks }) => { // V6's programme is a sample; the app shows the course's own month, and no promise of supervision nobody checked (QA-DEF-13434)
    const box = document.querySelector('#p1 .pvw')!; box.querySelector('h3')!.textContent = `Programme · ${title}`; box.querySelectorAll('.li .m').forEach((e, i) => { e.textContent = weeks[i].theme; }); box.querySelectorAll('.m').forEach(e => { if (e.textContent!.startsWith('🛡')) e.remove(); });
  }, fourWeeks(await loadPack(who.id === ('gym' as string) ? 'gymnastics' : who.id as 'drawing'), { ageBand: agesOfClass({ className: who.age }) })!);
  // Sample values only: the address is the app's own (a draft has no page name yet), and three answers are V6's fixed samples. The app answers from the coach's own timings and area, and never claims a trial class the coach did not offer.
  await v6.evaluate(([host, area]) => {
    document.querySelector('#p1 .brw span')!.textContent = `${host}/c/…`;
    const real: Record<string, string> = { 'What are the timings?': 'Classes run Mon, Wed, Fri at 4 PM, 5 PM, 6 PM.', 'Where are the classes?': `Classes are at ${area}.`, 'Can we try a class?': 'The coach will answer this one directly. Use Express interest to ask.' };
    document.querySelectorAll('#p1 .pvw b').forEach(b => { const words = real[b.textContent!]; if (words) b.nextElementSibling!.textContent = words; });
  }, [new URL(page.url()).host, who.area] as const);
  // The ages of a class are the prototype's samples: the app has none yet (OPEN-1, GAP-14).
  if (n === 2) await v6.evaluate(() => document.querySelectorAll('#p1 .pvw .li .m').forEach(e => { e.textContent = e.textContent!.replace(/ · Ages .*$/, ''); }));
  await noticed(v6, who);
  expect(await compare(page, v6, 'v6-profprev', f => info.outputPath(f))).toEqual([]);
});
test('the tabs move on every three seconds until one is tapped', async ({ page }) => {
  await toReady(page);
  const panel = page.getByTestId('v6-page-panel');
  await expect(panel).toContainText('Programme ·', { timeout: 4500 });
  await button(page, 'FAQ').click(); await expect(panel).toContainText('Questions parents ask');
  await page.waitForTimeout(3500); await expect(panel).toContainText('Questions parents ask');
  await expect(panel).toContainText('The coach will answer this one directly.');
});
test.describe('reduced motion', () => {
  test('the first tab stays', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' }); await toReady(page);
    await page.waitForTimeout(3600); await expect(page.getByTestId('v6-page-panel')).toContainText('About the programme');
  });
});
test('every width and height: the preview scrolls inside itself to its last line, and the cards and both buttons stay in sight without scrolling (CHG-23, V6-R-73, QA-DEF-13534)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await toReady(page); const panel = page.getByTestId('v6-page-panel'); await expect(panel).toContainText('About the programme');
  for (const [width, height] of [[390, 812], [320, 568], [360, 640], [430, 932], [390, 812]]) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(200);
    for (const name of ['Edit my profile look', 'Looks good']) await expect(button(page, name), `${name} at ${width}`).toBeInViewport({ ratio: 1 });
    if (height > 700) for (const name of [/, Scan QR code, Digital visiting card: scan QR code$/, /, Business profile, One tap to enquire\. WhatsApp profile link$/]) await expect(button(page, name), `${name} at ${width}`).toBeInViewport({ ratio: 1 });
    expect(await panel.evaluate(p => { const box = p.closest('[class]')!.parentElement!.parentElement!; box.scrollTop = 9999; const end = box.getBoundingClientRect().bottom + 1, last = [...p.querySelectorAll('*')].filter(e => !e.children.length && e.textContent).map(e => e.getBoundingClientRect().bottom); return Math.max(...last) <= end; }), `the last line at ${width}`).toBe(true);
  }
});
test('Skip to Today always works', async ({ page }) => {
  await toReady(page); await button(page, 'Skip to Today').click(); await expect(page.getByTestId('v6-profprev')).toHaveCount(0);
});
test('journey: from Create account to the snapshot', async ({ page }) => {
  await backend(page, { academy: false }); await fixtures(page, SUBJECTS[0], { fresh: true });
  await page.goto('/'); await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password');
  await button(page, 'Sign in').click();
  await page.getByLabel('Name', { exact: true }).fill('Ananya'); await page.getByRole('checkbox', { name: 'Drawing & Art', exact: true }).click(); await button(page, 'Continue').click();
  await expect(page.getByTestId('v6-academy')).toBeVisible(); await button(page, 'Continue').click();
  await expect(page.getByTestId('v6-b_schedule')).toBeVisible({ timeout: 15000 });
  await fillWeek(page, 'Mon Wed Fri 4pm Beginners');
  await button(page, 'Confirm my week').click(); await button(page, 'Your profile is ready →').click({ timeout: 15000 });
  await expect(page.getByTestId('v6-profprev')).toBeVisible(); await expect(page.getByText('Coach Ananya', { exact: true }).first()).toBeVisible();
});
for (const width of [320, 430]) test(`${width} points wide: nothing is pushed off the screen on any of the four screens`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 });
  const fits = async (id: string) => expect(await page.getByTestId(id).evaluate(e => [...e.querySelectorAll('[role=button],input,textarea,[role=heading]')]
    .filter(c => { const r = c.getBoundingClientRect(); return r.width && (r.left < -1 || r.right > innerWidth + 1); }).map(c => c.getAttribute('aria-label') ?? c.textContent))).toEqual([]);
  await atStepThree(page); await fits('v6-b_schedule');
  await button(page, '✋ Manual').click(); await fits('v6-b_schedule');
  await fillWeek(page, SAMPLE); await fits('v6-b_review');
  await button(page, 'Confirm my week').click(); await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15000 }); await fits('v6-build');
  await button(page, 'Your profile is ready →').click(); await fits('v6-profprev');
});
// V6-R-10: an Other subject borrows the nearest look, never its promises; and the address shown is one the app really serves.
const other = (id: string) => ({ ...SUBJECTS[1], id }) as unknown as Subject;
test('a chess coach’s page promises nothing from another subject, and its address is a page address', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toReady(page, other('chess'));
  const screen = page.getByTestId('v6-profprev');
  await expect(screen.getByText(`${new URL(page.url()).host}/c/…`, { exact: true })).toBeVisible();
  await expect(screen).not.toContainText('Letter sounds');
  await button(page, 'Programme').click(); await expect(screen).not.toContainText('sound');
  // Chess has a course of its own in the library, so the month shown is that course's.
  const month = fourWeeks(await loadPack('chess'), { ageBand: agesOfClass({ className: SUBJECTS[1].age }) })!;
  await expect(screen).toContainText(`Programme · ${month.title}`);
  for (const week of month.weeks) await expect(screen).toContainText(week.theme);
});
// 06-CONTENT-LIBRARY section 9: until a subject's own course may be shown, its coach gets the general course, never another subject's lessons.
test('swimming is held until a swimming teacher has read it: the page shows the general month', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toReady(page, other('swimming'));
  const screen = page.getByTestId('v6-profprev'), month = fourWeeks(await loadPack('general'), { ageBand: agesOfClass({ className: SUBJECTS[1].age }) })!;
  await button(page, 'Programme').click();
  await expect(screen).toContainText(`Programme · ${month.title}`);
  for (const week of month.weeks) await expect(screen).toContainText(week.theme);
  await expect(screen).not.toContainText('sound'); await expect(screen).not.toContainText('water');
  await expect(screen.getByText('Your swimming course is still being checked. Until then you see general lessons.', { exact: true })).toBeVisible(); await page.screenshot({ path: info.outputPath('held.png') }); // QA-DEF-13513; the picture is testing/v6/evidence/held-course.webp
});
test('QA-DEF-14011: a coach who chose no gender has the neutral avatar on the page picture, clear of the words (V6-R-46)', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); await toReady(page, { ...SUBJECTS[0], gender: null } as unknown as Subject);
  const top = page.getByTestId('v6-page-top'), avatar = top.locator('svg[aria-label$="avatar"]'); await expect(avatar).toHaveCount(1);
  const pic = (await avatar.boundingBox())!, box = (await top.boundingBox())!; expect(pic.x + pic.width).toBeLessThanOrEqual(box.x + box.width); expect(pic.y + pic.height).toBeLessThanOrEqual(box.y + box.height); expect(pic.x).toBeGreaterThan(await wordsEnd(page));
});
/** Where the longest line of the headline ends. */
const wordsEnd = (page: Page) => page.getByTestId('v6-page-top').getByRole('heading').evaluate(e => { const r = document.createRange(); r.selectNodeContents(e); return Math.max(...[...r.getClientRects()].map(b => b.right)); });
for (const size of ['L'] as const) for (const who of SUBJECTS) test(`QA-DEF-14011: at 320 the headline stands beside the character, ${who.id}, had ${size} before V6.5`, async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 812 }); await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(s => { const inner = window.fetch; const wrap = (f: typeof fetch): typeof fetch => async (i, n) => { const u = String(i instanceof Request ? i.url : i); if (!/\/rest\/v1\/coach_look/.test(u) || (n?.method ?? 'GET') !== 'GET') return f(i, n); const row = { size_id: `size:${s}` }; return new Response(JSON.stringify(String(new Headers(n?.headers).get('accept')).includes('object') ? row : [row]), { status: 200, headers: { 'Content-Type': 'application/json' } }); };
    let now = wrap(inner); Object.defineProperty(window, 'fetch', { configurable: true, get: () => now, set: f => { now = wrap(f); } }); }, size);
  await toReady(page, who); const top = page.getByTestId('v6-page-top'), picture = (await top.locator('img').boundingBox())!;
  await page.screenshot({ path: info.outputPath('page.png') }); expect(await wordsEnd(page)).toBeLessThanOrEqual(picture.x + picture.width * 0.2);
});
for (const who of SUBJECTS) test(`640 and 812 high, 320 to 430 wide, ${who.id}: both cards and both buttons are in sight without scrolling; the preview gives up the height, and all of it and the notice can be reached inside it (QA-DEF-15009, 15010)`, async ({ page }, info) => {
  test.setTimeout(90_000);
  await page.emulateMedia({ reducedMotion: 'reduce' }); await toReady(page, who);
  for (const height of [640, 812]) for (const width of [320, 360, 390, 430]) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(300); await page.screenshot({ path: info.outputPath(`${width}x${height}.png`) }); const bar = (await button(page, 'Edit my profile look').boundingBox())!.y; /* in the bar, or in its place when all fits */
    for (const name of [/, Scan QR code, Digital visiting card: scan QR code$/, /, Business profile, One tap to enquire\. WhatsApp profile link$/]) { const b = (await button(page, name).boundingBox())!; expect(b.y + b.height, `${name} at ${width} x ${height}`).toBeLessThanOrEqual(bar); }
    const card = (await button(page, /, Scan QR code, Digital visiting card: scan QR code$/).boundingBox())!, scan = (await page.getByText('Scan QR code', { exact: true }).boundingBox())!; expect(scan.y + scan.height, `Scan QR code at ${width} x ${height}`).toBeLessThanOrEqual(card.y + card.height); expect(scan.x).toBeGreaterThanOrEqual(card.x); expect(scan.x + scan.width).toBeLessThanOrEqual(card.x + card.width);
    for (const name of ['Edit my profile look', 'Looks good']) await expect(button(page, name)).toBeInViewport({ ratio: 1 });
    const box = page.getByTestId('v6-preview'); expect((await box.boundingBox())!.height).toBeGreaterThanOrEqual(239);
    await button(page, 'FAQ').click(); await expect(page.getByTestId('v6-page-panel')).toContainText('Questions parents ask');
    if (['gym', 'gymnastics', 'football'].includes(who.id)) { const note = box.getByText(/not yet reviewed/); await note.scrollIntoViewIfNeeded(); await expect(note).toBeInViewport({ ratio: 1 }); expect(await page.getByTestId('v6-body').last().evaluate(e => e.scrollTop)).toBe(0); }
  }
});
// Founder, 16 Dec: a sport course not yet read by a qualified coach carries a visible notice, so nobody has to scroll to find it.
for (const who of SUBJECTS.filter(s => ['gym', 'gymnastics', 'football'].includes(s.id))) test(`${who.id}: the notice is in sight as the screen opens, at every size; where the page is higher than its window it stands first and scrolls away with it (CHG-24)`, async ({ page }, info) => {
  test.setTimeout(90_000); await page.setViewportSize({ width: 320, height: 568 }); await page.emulateMedia({ reducedMotion: 'reduce' }); await toReady(page, who);
  const box = page.getByTestId('v6-preview'), note = box.getByText(/not yet reviewed/), top = page.getByTestId('v6-page-top');
  for (const [width, height] of [[320, 568], [320, 640], [360, 640], [375, 667], [390, 640], [430, 640], [320, 812], [360, 812], [390, 812], [430, 932]]) {
    await page.setViewportSize({ width, height }); await page.waitForTimeout(300); await page.screenshot({ path: info.outputPath(`${width}x${height}.png`) });
    await expect.soft(note, `the notice at ${width} x ${height}`).toBeInViewport({ ratio: 1 });
    const above = (await note.boundingBox())!.y < (await top.boundingBox())!.y; if (height < 700) expect.soft(above, `first at ${width} x ${height}`).toBe(true); if (width === 390 && height === 812) expect.soft(above, 'as before at 390 x 812').toBe(false);
  }
  await page.setViewportSize({ width: 320, height: 640 }); await page.waitForTimeout(300); await box.hover(); await page.mouse.wheel(0, 2000); await expect(note).not.toBeInViewport();
});
