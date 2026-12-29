// V6.4 around the sheet: Help on Your page is ready (CHG-08), the same time on Your week (CHG-03), Back on Building (CHG-04), Profile and Skip (CHG-07),
// the place in a long page kept (CHG-10) and Looks good to Today (CHG-18), beside the locked prototype. Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { differences, measure } from './compare';
import { SUBJECTS, button, byHand, compare, protoScreen, toReview, type Subject } from './week-support';

async function toReady(page: Page, who: Subject = SUBJECTS[0]) {
  await toReview(page, who, 'Mon Wed Fri 4pm Beginners'); await button(page, 'Confirm my week').click(); await button(page, 'Your profile is ready →').click({ timeout: 15_000 }); await expect(page.getByTestId('v6-profprev')).toBeVisible();
}
const help = (page: Page) => page.getByTestId('v6-help'), down = (page: Page) => page.getByTestId('v6-body').last().evaluate(e => Math.round(e.scrollTop));

for (const who of SUBJECTS) test(`${who.id}: Help matches V6: as it opens, an answer, no answer (CHG-08)`, async ({ page, browser }, info) => {
  test.setTimeout(90_000); await page.emulateMedia({ reducedMotion: 'reduce' }); await toReady(page, who); await button(page, 'Help').click(); await expect(help(page)).toBeVisible();
  for (const [name, ask] of [['open', ''], ['answer', 'How do I use the QR code?'], ['none', 'What fee should I charge?']]) {
    if (ask) { await page.getByLabel('Ask a question about this screen', { exact: true }).fill(ask); await button(page, 'Ask').click(); }
    // The window alone: the page behind it is compared in page-ready.spec.ts. A closed question's answer is in V6's page too, unseen.
    const v6 = await protoScreen(browser, who, 'profprev'); await v6.evaluate(`act('helpgo',1);helpQ=${JSON.stringify(ask)};render()`); await v6.evaluate(() => { document.querySelectorAll('#p1 .hlp details:not([open]) p').forEach(e => e.remove()); (document.activeElement as HTMLElement | null)?.blur(); });
    await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur()); await v6.locator('#p1').screenshot({ path: info.outputPath(`${name}-v6.png`) }); await page.screenshot({ path: info.outputPath(`${name}-app.png`) });
    expect.soft(differences(await measure(v6, '#p1 .hov'), (await measure(page, '[data-testid=v6-help]')).filter(i => i.kind !== 'picture'), []), name).toEqual([]);
  }
});
test('Help never makes an answer up, opens each group, and closes by cross, Back and Escape with the focus on Help again (CHG-08, V6-R-64)', async ({ page }) => {
  await toReady(page); await button(page, 'Help').click(); const ask = page.getByLabel('Ask a question about this screen', { exact: true });
  await ask.fill('Can you give me a discount?'); await ask.press('Enter'); await expect(help(page).getByText('No answer for that yet', { exact: true })).toBeVisible();
  for (const group of ['Profile', 'WhatsApp', 'QR code', 'Set up']) { await help(page).getByRole('button', { name: group, exact: true }).click(); await expect(help(page).getByRole('button', { name: group, exact: true })).toHaveAttribute('aria-pressed', 'true'); }
  await button(page, 'Close help').click(); await expect(help(page)).toHaveCount(0); await expect(button(page, 'Help')).toBeFocused();
  await page.keyboard.press('Enter'); await expect(help(page)).toBeVisible(); await page.keyboard.press('Escape'); await expect(help(page)).toHaveCount(0); await expect(button(page, 'Help')).toBeFocused();
  await button(page, 'Help').click(); await page.goBack(); await expect(help(page)).toHaveCount(0); await expect(page.getByTestId('v6-profprev')).toBeVisible();
});
for (const who of SUBJECTS) test(`${who.id}: Your week with two classes at the same time matches V6 (CHG-03)`, async ({ page, browser }, info) => {
  const words = 'Mon Wed Fri 4pm Beginners, Mon Wed 4:30pm Intermediate, Sat 10am Advanced'; await toReview(page, who, words); await expect(page.getByText(/^Same time as/).first()).toBeVisible();
  await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 10_000 }); expect(await compare(page, await protoScreen(browser, who, 'b_review', `S.sessions=parseWeek('${words}');`), 'v6-b_review', n => info.outputPath(n))).toEqual([]);
});
test('Building: Back goes to the classes, which are saved (CHG-04)', async ({ page }) => {
  await toReview(page, SUBJECTS[0], 'Mon Wed Fri 4pm Beginners'); await button(page, 'Confirm my week').click(); await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15_000 });
  await button(page, 'Back to your classes').click(); await expect(page.getByTestId('v6-classes')).toBeVisible(); await expect(page.getByTestId('v6-b_schedule')).toHaveCount(0);
});
/** Every class written waits this long. */
const slow = (page: Page, ms: number) => page.evaluate(ms => { const w = window as any, inner = w.fetch; w.__slow = ms; w.fetch = async (i: any, n: any) => { if (/save_class_session/.test(String(i?.url ?? i))) await new Promise(ok => setTimeout(ok, w.__slow)); return inner(i, n); }; }, ms);
const made = (page: Page) => page.evaluate(() => { const saves = (window as any).__v6.saves as { id: string; starts_at: string }[]; return { twice: saves.length - new Set(saves.map(s => s.id)).size, when: [...new Set(saves.map(c => new Date(c.starts_at).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })))].sort() }; });
const row = (page: Page, name: string) => page.getByTestId('v6-b_review').getByText(name, { exact: true });
test('Back while the week is being saved: what is made stands in the week, a class added then is saved by the next save, and the count is of all of them (F1)', async ({ page }, info) => {
  test.setTimeout(90_000); await toReview(page, SUBJECTS[0], 'Mon 4pm Art, Tue 5pm Clay'); await slow(page, 500); await button(page, 'Confirm my week').click(); await expect(page.getByTestId('v6-build')).toBeVisible(); await page.waitForTimeout(400);
  await button(page, 'Back to your classes').click(); await expect(page.getByTestId('v6-b_review')).toBeVisible(); await expect(row(page, 'Being saved')).toHaveCount(2); await expect(button(page, 'Remove Art')).toHaveCount(0); await expect(button(page, 'Confirm my week')).toBeDisabled(); await page.screenshot({ path: info.outputPath('saving.png') });
  await button(page, '+ Add a class').click(); await button(page, '✋ Manual').click(); await byHand(page, ['Sat'], '10 AM', 'Pottery'); await button(page, 'Preview my week').click(); await expect(row(page, 'Already in your week')).toHaveCount(2, { timeout: 15_000 }); await expect(button(page, 'Remove Pottery')).toBeVisible(); await page.screenshot({ path: info.outputPath('made.png') });
  await page.evaluate(() => { (window as any).__slow = 0; }); await button(page, 'Confirm my week').click(); await expect(page.getByText('Created 3 classes and 3 weekly sessions', { exact: true })).toBeVisible({ timeout: 15_000 }); expect(await made(page)).toEqual({ twice: 0, when: ['Mon 16:00', 'Sat 10:00', 'Tue 17:00'] });
  const setups = await page.evaluate(() => ((window as any).__v6.setups ?? []).flatMap((s: any) => s.p_items.map((i: any) => `${i.day} ${i.start}`))); expect(setups.sort()).toEqual(['0 16:00', '1 17:00', '5 10:00']); // each once
});
test('Back while the week is being saved: a class removed then is never made (F1)', async ({ page }) => {
  test.setTimeout(90_000); await toReview(page, SUBJECTS[0], 'Mon Tue Wed Thu Fri Sat 4pm Art, Sun 5pm Clay'); await slow(page, 500); await button(page, 'Confirm my week').click(); await page.waitForTimeout(400); await button(page, 'Back to your classes').click(); await button(page, 'Remove Clay').click(); await expect(row(page, 'Clay')).toHaveCount(0);
  await expect(page.getByTestId('v6-classes')).toBeVisible({ timeout: 15_000 }); /* nothing waits any more */ expect((await made(page)).when).toEqual(['Fri', 'Mon', 'Sat', 'Thu', 'Tue', 'Wed'].map(d => `${d} 16:00`));
});
test('the app closed while the week is being saved: what has begun is not a draft, the rest is, and the next save makes only what is missing (F1, S2-1)', async ({ page }) => {
  test.setTimeout(90_000); await toReview(page, SUBJECTS[0], 'Mon Tue Wed Thu Fri Sat 4pm Art, Sun 5pm Clay'); await slow(page, 700); await button(page, 'Confirm my week').click(); await expect.poll(async () => (await made(page)).when.length, { timeout: 15_000 }).toBe(6); await page.reload();
  await expect(page.getByTestId('v6-b_review')).toBeVisible({ timeout: 15_000 }); await expect(button(page, 'Remove Clay')).toBeVisible(); await expect(row(page, 'Not finished yet')).toHaveCount(1, { timeout: 10_000 }); await expect(button(page, 'Remove Art')).toHaveCount(0);
  await button(page, 'Confirm my week').click(); await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15_000 }); expect(await there(page)).toEqual(whole(...['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => `${d} 16:00`), 'Sun 17:00'));
});
/** Every class there is, by weekday and hour; the setups told to the server since the page opened. */
const there = (page: Page) => page.evaluate(() => { const n: Record<string, number> = {}, all = (window as any).__coachFixture.classes as { id: string; starts_at: string }[]; for (const c of all) { const k = new Date(c.starts_at).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }); n[k] = (n[k] ?? 0) + 1; } return { ...n, twice: all.length - new Set(all.map(c => c.id)).size }; });
/** Every week of these, none twice: eight, or seven of a class that has ended today (each lasts an hour; one that runs now is made, P377). */
const whole = (...when: string[]) => { const [day, hour] = new Date().toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }).split(/,? /); return { ...Object.fromEntries(when.map(w => [w, w.slice(0, 3) === day && `${String(Number(w.slice(4, 6)) + 1).padStart(2, '0')}${w.slice(6)}` <= hour ? 7 : 8])), twice: 0 }; };
const told = (page: Page) => page.evaluate(() => ((window as any).__v6.setups ?? []).flatMap((s: any) => s.p_items.map((i: any) => `${i.day} ${i.start}`)).sort());
/** The nth write of the 4 PM class is refused, once. */
const refuse = (page: Page, nth: number) => page.evaluate(nth => { const w = window as any, inner = w.fetch; let n = 0; w.fetch = async (i: any, x: any) => /save_class_session/.test(String(i?.url ?? i)) && new Date(JSON.parse(x.body).begins_at).toLocaleString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) === '16:00' && ++n === nth ? new Response('{"message":"no"}', { status: 500 }) : inner(i, x); }, nth);
for (const again of [false, true]) test(`the third week of a class is refused, Back${again ? ', the page opened again' : ''}: Your week says that it is not finished, and Confirm makes the missing weeks, also beside a class of the same name and day (S2-1)`, async ({ page }, info) => {
  test.setTimeout(90_000); await toReview(page, SUBJECTS[0], 'Mon 4pm Art, Mon 6pm Art'); await refuse(page, 3); await button(page, 'Confirm my week').click(); await expect(button(page, 'Try again')).toBeVisible({ timeout: 15_000 }); await button(page, 'Back to your classes').click(); await page.waitForTimeout(700);
  await expect(page.getByTestId('v6-b_review')).toBeVisible(); const before = await told(page); expect(before).toEqual(['0 18:00']); if (again) { await page.reload(); await expect(page.getByTestId('v6-b_review')).toBeVisible({ timeout: 15_000 }); }
  await expect(row(page, 'Not finished yet')).toHaveCount(1); await expect(page.getByRole('button', { name: /^Remove/ })).toHaveCount(0); await page.screenshot({ path: info.outputPath('unfinished.png') }); expect(await there(page)).toEqual({ ...whole('Mon 18:00'), 'Mon 16:00': 2 });
  await button(page, 'Confirm my week').click(); await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15_000 }); expect(await there(page)).toEqual(whole('Mon 16:00', 'Mon 18:00')); await expect.poll(() => told(page)).toEqual(again ? ['0 16:00'] : ['0 16:00', '0 18:00']);
  await button(page, 'Back to your classes').click(); await expect(page.getByTestId('v6-classes')).toBeVisible();
});
test('the page closed after four weeks of two classes of one name and day: both are not finished, and Confirm makes the rest (S2-1)', async ({ page }) => {
  test.setTimeout(90_000); await toReview(page, SUBJECTS[0], 'Mon 4pm Art, Mon 6pm Art'); await slow(page, 500); await button(page, 'Confirm my week').click(); await expect.poll(async () => page.evaluate(() => (window as any).__v6.saves.length), { timeout: 15_000, intervals: [50] }).toBeGreaterThanOrEqual(4); await page.reload();
  await expect(page.getByTestId('v6-b_review')).toBeVisible({ timeout: 15_000 }); await expect(row(page, 'Not finished yet')).toHaveCount(2); await expect(page.getByRole('button', { name: /^Remove/ })).toHaveCount(0);
  await button(page, 'Confirm my week').click(); await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15_000 }); expect(await there(page)).toEqual(whole('Mon 16:00', 'Mon 18:00')); await expect.poll(() => told(page)).toEqual(['0 16:00', '0 18:00']);
});
test('the very first week is refused: the class is a draft again with Remove, and Confirm makes it (S2-1)', async ({ page }) => {
  await toReview(page, SUBJECTS[0], 'Mon 4pm Art, Mon 6pm Clay'); await refuse(page, 1); await button(page, 'Confirm my week').click(); await expect(button(page, 'Try again')).toBeVisible({ timeout: 15_000 }); await button(page, 'Back to your classes').click(); await expect(button(page, 'Remove Art')).toBeVisible(); await expect(row(page, 'Not finished yet')).toHaveCount(0);
  await button(page, 'Confirm my week').click(); await expect(button(page, 'Your profile is ready →')).toBeVisible({ timeout: 15_000 }); expect(await there(page)).toEqual(whole('Mon 16:00', 'Mon 18:00')); expect(await told(page)).toEqual(['0 16:00', '0 18:00']);
});
test('Looks good goes to Today, not to Make it yours (CHG-18)', async ({ page }) => {
  await toReady(page); await expect(button(page, 'Edit with the full library')).toHaveCount(0); await button(page, 'Looks good').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
test('Edit my profile look, a choice far down keeps the place, Profile goes back to the page and Skip to Home, on Library too (CHG-07, 09, 10; V6-R-65)', async ({ page }) => {
  await toReady(page); await button(page, 'Edit my profile look').click(); await expect(page.getByTestId('v6-personalise')).toBeVisible();
  const pro = page.getByRole('radio', { name: 'Professional', exact: true }); await page.getByTestId('v6-body').last().evaluate(e => { e.scrollTop = e.scrollHeight; }); await expect(pro).toBeInViewport(); expect(await down(page)).toBeGreaterThan(200); const before = (await pro.boundingBox())!.y; // the headline above can take one line more: what must not move is the choice under the finger
  await pro.click(); await expect(pro).toHaveAttribute('aria-checked', 'true'); await page.waitForTimeout(500); expect(await down(page)).toBeGreaterThan(200); expect(Math.abs((await pro.boundingBox())!.y - before)).toBeLessThan(3);
  await button(page, 'Back to your profile').click(); await expect(page.getByTestId('v6-profprev')).toBeVisible();
  await button(page, 'Edit my profile look').click(); await page.getByRole('button', { name: /^Browse the full library/ }).click(); await expect(page.getByTestId('v6-library')).toBeVisible();
  await button(page, 'Back to your profile').click(); await expect(page.getByTestId('v6-profprev')).toBeVisible();
  await button(page, 'Edit my profile look').click(); await button(page, 'Skip to Home').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
