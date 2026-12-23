// V6-XSC-10 The assistant's attendance. V6 does not draw it: it is measured against the real Attendance screen
// (V6-SCR-24, which attendance.spec.ts compares with the prototype). Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { SIZES, fits, open as openCoach, toClass } from './classesFixture';
import { measure, type Item } from './compare';
import { reach } from './reach';

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true }), mark = (page: Page, name: string) => page.getByRole('radio', { name, exact: true });
const KIDS = ['Aarav', 'Mira S', 'Anantha Lakshmi Venkataraman', 'Diya'];
type Setup = { size?: string; none?: boolean; roster?: Record<string, unknown>; marks?: Record<string, string>; token?: boolean };
async function start(page: Page, o: Setup = {}) {
  await backend(page, { academy: false });
  await page.addInitScript(({ o, kids }) => {
    const next = window.fetch.bind(window), w = window as any, soon = (h: number) => new Date(Date.now() + h * 3600_000).toISOString(); w.__sent = []; w.__fail ??= []; w.__hold = []; w.__go = []; w.__saved = false;
    window.fetch = async (input, init) => {
      const path = new URL(String(input instanceof Request ? input.url : input), location.origin).pathname, name = path.split('/').pop()!, reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
      if (w.__hold.includes(name)) await new Promise<void>(r => w.__go.push(r));
      if (w.__fail.includes(name)) return reply({ message: 'Injected fixture failure' }, 500);
      if (name === 'coach_look') return reply({ size_id: `size:${o.size ?? 'M'}` });
      if (name === 'coach_profile') return reply({ gender: 'F', expertise: ['drawing'] });
      if (name === 'profiles') return reply({ display_name: 'Ananya' });
      if (name === 'assistant_my_access') return reply({ academy_id: 'a1', academy_name: 'Fictional Clay Studio', expires_at: '2027-01-15T00:00:00Z', batches: [{ id: 'b1', name: 'Beginners' }, { id: 'b2', name: 'Saturday Painting' }] });
      if (name === 'student_safety_flags') return reply(['k2']);
      if (name === 'assistant_classes') return reply(o.none ? [] : [{ id: 's1', batch_id: 'b1', batch_name: 'Beginners', starts_at: soon(1), ends_at: soon(2), room: 'Private room', status: 'scheduled', attendance_revision: 0 }, { id: 's2', batch_id: 'b2', batch_name: 'Saturday Painting', starts_at: soon(4), ends_at: soon(5), room: '', status: 'cancelled', attendance_revision: 0 }]);
      if (name === 'assistant_class_roster') return reply({ id: 's1', status: 'scheduled', revision: w.__saved ? 1 : 0, context: 'ctx', students: kids.map((n, i) => ({ id: `k${i + 1}`, name: n, mark: (w.__saved ? w.__sent[0].marks[i].status : o.marks?.[n]) ?? null })), ...o.roster });
      if (name === 'assistant_save_attendance') { w.__sent.push(JSON.parse(String(init!.body))); w.__saved = true; return reply(1); }
      return next(input, init);
    };
  }, { o, kids: KIDS });
}
async function signIn(page: Page, before: () => Promise<unknown> = async () => undefined) {
  await page.goto('/'); await before(); await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('assistant@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await button(page, 'Sign in').click();
}
const set = (page: Page, key: '__fail' | '__hold', names: string[]) => page.evaluate(([k, n]) => { (window as any)[k as string] = n; if (k === '__hold') for (const g of (window as any).__go.splice(0)) g(); }, [key, names] as const);
const quiet = async (page: Page) => { await page.mouse.move(0, 0); await expect(page.getByTestId('v6-toast')).toHaveCount(0, { timeout: 8000 }); };
const list = async (page: Page) => { await expect(page.getByRole('button', { name: /^Open Beginners/ })).toBeVisible(); await quiet(page); };
const openClass = async (page: Page) => { await list(page); await page.getByRole('button', { name: /^Open Beginners/ }).click(); await expect(page.getByText('Mark each student', { exact: true })).toBeVisible(); await page.mouse.move(0, 0); };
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
