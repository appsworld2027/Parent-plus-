// V6-XSC-10 The assistant's attendance. V6 does not draw it: it is measured against the real Attendance screen
// (V6-SCR-24, which attendance.spec.ts compares with the prototype). Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { button, list, mark, openClass, quiet, set, signIn, start } from './assistantFixture';
import { SIZES, fits, open as openCoach, toClass } from './classesFixture';
import { measure, type Item } from './compare';
import { reach } from './reach';

const touchable = async (page: Page, root: string) => { for (const b of [...await page.getByTestId(root).getByRole('button').all(), ...await page.getByTestId(root).getByRole('radio').all()]) { const r = await reach(b); expect.soft(Math.min(r.w, r.h), (await b.getAttribute('aria-label')) ?? '').toBeGreaterThanOrEqual(44); } };
const drawn = ({ h, bg, radius, border }: Item) => ({ h, bg, radius, border }), words = ({ size, weight, color }: Item) => ({ size, weight, color });

test('attendance is drawn with the parts of the V6 Attendance screen', async ({ page, browser }, info) => {
  const coach = await browser.newPage({ viewport: { width: 390, height: 812 } }); await openCoach(coach); await toClass(coach); await coach.getByText('Attendance', { exact: true }).click(); await expect(coach.getByTestId('v6-attendance')).toBeVisible();
  await expect(coach.getByTestId('v6-loading')).toHaveCount(0); await coach.getByRole('group', { name: 'Aarav', exact: true }).getByRole('button', { name: 'Present' }).click(); await coach.mouse.move(0, 0); const want = await measure(coach, '[data-testid=v6-attendance]'); await coach.close();
  await start(page); await signIn(page); await list(page); await page.screenshot({ path: info.outputPath('list.png') }); await openClass(page); await mark(page, 'Aarav Present').click(); await page.mouse.move(0, 0); await page.screenshot({ path: info.outputPath('roster.png') });
  const got = await measure(page, '[data-testid=v6-assistant]'), at = (items: Item[], kind: Item['kind'], text: string) => items.find(i => i.kind === kind && i.text === text)!;
  expect(drawn(at(got, 'button', 'Aarav Present'))).toEqual(drawn(at(want, 'button', 'Present'))); expect(drawn(at(got, 'button', 'Aarav Absent'))).toEqual(drawn(at(want, 'button', 'Absent')));
  expect(words(at(got, 'text', 'Present'))).toEqual(words(at(want, 'text', 'Present'))); expect(words(at(got, 'text', 'Absent'))).toEqual(words(at(want, 'text', 'Absent')));
  expect(words(at(got, 'text', 'Aarav'))).toEqual(words(at(want, 'text', 'Aarav'))); expect(at(got, 'text', 'Aarav').x).toBe(at(want, 'text', 'Aarav').x); expect(words(at(got, 'text', 'Fictional Clay Studio'))).toEqual(words(at(want, 'text', 'Attendance')));
  expect({ ...drawn(at(got, 'button', 'Save attendance')), w: at(got, 'button', 'Save attendance').w }).toEqual({ ...drawn(at(want, 'button', 'Done')), w: at(want, 'button', 'Done').w });
  for (const id of ['workspace-scroll', 'v6-bottombar', 'v6-topbar']) await expect(page.getByTestId(id)).toHaveCount(0); await expect(page.getByText(/Private room|Fee|Phone|Guardian/i)).toHaveCount(0);
});
test('every child is marked, attendance is saved once, and it cannot be changed afterwards', async ({ page }, info) => {
  await start(page); await signIn(page); await openClass(page); await mark(page, 'Aarav Late').click(); await button(page, 'Save attendance').click(); const why = page.getByRole('alert').filter({ hasText: 'Mark every student before saving.' }); await expect(why).toBeInViewport();
  await button(page, 'Mark everyone present').click(); await mark(page, 'Diya Excused').focus(); await page.keyboard.press('Space'); await expect(mark(page, 'Diya Excused')).toHaveAttribute('aria-checked', 'true'); await button(page, 'Save attendance').click(); await expect(page.getByText('Attendance saved.', { exact: true })).toBeInViewport();
  const sent = await page.evaluate(() => (window as any).__sent); expect(sent).toHaveLength(1); expect(sent[0].marks.map((m: any) => m.status)).toEqual(['present', 'present', 'present', 'excused']); await page.screenshot({ path: info.outputPath('saved.png') });
  await page.getByRole('button', { name: /^Open Beginners/ }).click(); await expect(page.getByText('Attendance is already saved. Ask the coach to correct it.', { exact: true })).toBeVisible(); await expect(page.getByRole('radio')).toHaveCount(0); await expect(button(page, 'Save attendance')).toHaveCount(0); await touchable(page, 'v6-assistant'); await page.screenshot({ path: info.outputPath('read-only.png') });
});
test('a refused save keeps the marks; failed and empty lists are told apart', async ({ page }, info) => {
  await start(page); await signIn(page, () => page.evaluate(() => { (window as any).__fail = ['assistant_classes']; })); await expect(page.getByRole('alert').filter({ hasText: 'Your classes could not be loaded.' })).toBeVisible(); await quiet(page); await page.screenshot({ path: info.outputPath('list-failed.png') });
  await set(page, '__fail', ['assistant_save_attendance', 'student_safety_flags']); await button(page, 'Try again').click(); await openClass(page); await button(page, 'Mark everyone present').click(); await button(page, 'Save attendance').click();
  await expect(page.getByRole('alert').filter({ hasText: 'Attendance could not be saved. Nothing was saved.' })).toBeInViewport(); await expect(mark(page, 'Aarav Present')).toHaveAttribute('aria-checked', 'true'); await page.screenshot({ path: info.outputPath('refused.png') });
});
test('no classes', async ({ page }, info) => { await start(page, { none: true }); await signIn(page); await expect(page.getByText('No classes in your batches in the last 3 days or the next day.', { exact: true })).toBeVisible(); await quiet(page); await page.screenshot({ path: info.outputPath('none.png') }); });
for (const [size, width] of [...SIZES, ['S', 320], ['S', 430], ['L', 430], ['M', 390]] as const) test(`nothing is cut or overlaps, ${size} text at ${width}`, async ({ page }, info) => {
  await page.setViewportSize({ width, height: 812 }); await start(page, { size }); await signIn(page); await list(page); await fits(page, 'assistant', width); await touchable(page, 'v6-assistant'); await openClass(page); expect((await measure(page, '[data-testid=v6-assistant]')).find(i => i.text === 'Mark each student')!.size).toBeCloseTo(18 * { S: 0.92, M: 1, L: 1.12 }[size], 1); await fits(page, 'assistant', width); await touchable(page, 'v6-assistant'); await page.getByTestId('v6-body').evaluate(e => e.scrollTo(0, 0)); await page.screenshot({ path: info.outputPath('roster.png') });
});
