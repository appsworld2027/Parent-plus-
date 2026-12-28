// Slow answers (the walk of 28 Dec 2026): Home and Feedback come back with what was known and renew it quietly, End class answers the tap at once, and nothing moves on "Sent to parents".
import { expect, test, type Page } from '@playwright/test';
import { klass, line } from './memoryRows';
import { SESSIONS, SUBJECTS, at, button, people, sendOne, sent, signIn, tab } from './studentsBackend';

type Any = any;
const SLOW = 1200, AT_ONCE = { timeout: 700 };
/** From now on every answer takes this long. `__gone`: how many were asked for. */
const slow = (page: Page, ms = SLOW) => page.evaluate(ms => { const w = window as Any; w.__slow = ms; w.__calls = []; if (w.__slowly) return; w.__slowly = true; const inner = window.fetch.bind(window); window.fetch = async (i: Any, o?: Any) => { const url = String(i?.url ?? i); if (!url.includes('.supabase.co')) return inner(i, o); w.__calls.push(url); await new Promise(r => setTimeout(r, w.__slow)); return inner(i, o); }; }, ms);
const calls = (page: Page, part: string): Promise<number> => page.evaluate(p => (window as Any).__calls.filter((u: string) => u.includes(p)).length, part);
const go = (page: Page, name: 'Home' | 'Students' | 'Feedback') => page.getByTestId('v6-bottombar').getByRole('button', { name }).click();
/** Whether the grey cards stood there at any moment from now on. */
const watch = (page: Page) => page.evaluate(() => { const w = window as Any; w.__grey = 0; const t0 = performance.now(); const look = () => { if (document.querySelector('[data-testid="v6-loading"]')) w.__grey = Math.max(w.__grey, performance.now() - t0); requestAnimationFrame(look); }; look(); });
const grey = (page: Page): Promise<number> => page.evaluate(() => (window as Any).__grey);
const change = (page: Page, f: (d: Any) => void) => page.evaluate(`(${f.toString()})(window.__data)`);
const running = () => people(SUBJECTS[0], { class_sessions: [...SESSIONS.slice(0, 4), { ...SESSIONS[4], starts_at: at('2026-12-23', '17:00'), ends_at: at('2026-12-23', '18:00') }], class_runs: [], 'rpc class_memory': [[]], class_activity_ticks: [] });
const reviewed = (...rows: Any[]) => people(SUBJECTS[0], { class_sessions: [SESSIONS[4], SESSIONS[5]], 'rpc class_memory': [rows] });
const SAID = klass(SESSIONS[4] as Any, { notes: [line({ section: 'class', body: 'Good focus' })] });

test('Home comes back at once with what it showed, and what changed meanwhile appears', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: running() }); await expect(button(page, 'End class')).toBeVisible(); await go(page, 'Students'); await expect(page.getByTestId('v6-students')).toBeVisible();
  await change(page, d => { d.batches[0].name = 'Early birds'; }); await slow(page); await watch(page); await go(page, 'Home');
  await expect(button(page, 'End class')).toBeVisible(AT_ONCE); await expect(page.getByText('Early birds').first()).toBeVisible({ timeout: 8000 }); expect(await grey(page)).toBeLessThan(400);
});
test('Home with a class that just ended comes back at once too', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: reviewed() }); await expect(page.getByText('Review Beginners', { exact: true })).toBeVisible(); await go(page, 'Students'); await expect(page.getByTestId('v6-students')).toBeVisible();
  await slow(page); await watch(page); await go(page, 'Home'); await expect(page.getByText('Review Beginners', { exact: true })).toBeVisible(AT_ONCE); expect(await grey(page)).toBeLessThan(400);
});
test('Home: a refusal is said, not hidden behind what was there before', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: running() }); await go(page, 'Students'); await page.evaluate(() => { (window as Any).__broken.push('class_sessions'); }); await go(page, 'Home');
  await expect(page.getByTestId('v6-error')).toBeVisible({ timeout: 15_000 }); await expect(button(page, 'End class')).toHaveCount(0);
});
test('Home of another day does not begin with yesterday', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: running() }); await go(page, 'Students'); await expect(page.getByTestId('v6-students')).toBeVisible(); await page.clock.setFixedTime(new Date(at('2026-12-24', '17:20')));
  await slow(page); await go(page, 'Home'); await expect(page.getByTestId('v6-today').getByTestId('v6-loading')).toBeVisible(AT_ONCE); await expect(page.getByTestId('v6-loading')).toHaveCount(0, { timeout: 15_000 });
});
test('messages another phone has sent are not sent from the Home of before', async ({ page }) => {
  const draft = { id: 'd1', academy_id: 'academy-test', voice_note_id: 'n1', voice_notes: { batch_id: (people(SUBJECTS[0]).batches as Any[])[0].id }, voice_draft_items: [{ id: 'i1', student_id: null, text: 'The group worked well.', status: 'pending', scope: 'batch', name_unclear: false, flag_category: null }] };
  await signIn(page, SUBJECTS[0], { data: people(SUBJECTS[0], { class_sessions: SESSIONS.slice(0, 4), voice_drafts: [draft] }) }); await expect(button(page, 'Approve and send all')).toBeVisible(); await go(page, 'Students'); await expect(page.getByTestId('v6-students')).toBeVisible();
  await change(page, d => { d.voice_drafts = []; }); await slow(page); await go(page, 'Home'); const box = await button(page, 'Approve and send all').boundingBox(AT_ONCE); await button(page, 'Approve and send all').click(AT_ONCE);
  const works = button(page, 'Please wait…'); await expect(works).toBeVisible({ timeout: 300 }); await expect(works).toBeDisabled(); expect((await works.boundingBox())!.y).toBe(box!.y); expect((await works.boundingBox())!.height).toBe(box!.height); await expect(works).toHaveCount(0, { timeout: 8000 }); await expect(button(page, 'Approve and send all')).toHaveCount(0, { timeout: 8000 });
  await page.waitForTimeout(1500); expect((await sent(page)).filter(x => /queue_parent_feedback|save_observation|finish_voice_draft/.test(x[0]))).toEqual([]);
});
test('Feedback comes back at once, and a review saved meanwhile on another phone appears', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: reviewed() }); await go(page, 'Feedback'); await expect(page.getByText('Review Beginners', { exact: true })).toBeVisible(); await go(page, 'Students'); await expect(page.getByTestId('v6-students')).toBeVisible();
  await page.evaluate(row => { (window as Any).__data['rpc class_memory'] = [[row]]; }, SAID as Any); await slow(page); await watch(page); await go(page, 'Feedback');
  await expect(page.getByText('Review Beginners', { exact: true })).toBeVisible(AT_ONCE); await expect(page.getByText('1 review', { exact: true })).toBeVisible({ timeout: 8000 }); await expect(page.getByText('Review Beginners', { exact: true })).toHaveCount(0); expect(await grey(page)).toBeLessThan(400);
});
test('Feedback: when what was kept is refused, no class is offered as if it were not reviewed', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: reviewed() }); await go(page, 'Feedback'); await expect(page.getByText('Review Beginners', { exact: true })).toBeVisible(); await go(page, 'Students'); await page.evaluate(() => { (window as Any).__broken.push('class_memory'); }); await go(page, 'Feedback');
  await expect(page.getByTestId('v6-error')).toBeVisible({ timeout: 15_000 }); await expect(page.getByText('Review Beginners', { exact: true })).toHaveCount(0);
});
test('End class says at once that it works, asks once on a double tap, and Home goes on as soon as the server has answered', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: { ...running(), 'rpc end_class': [{}] } as Any }); const end = button(page, 'End class'), box = await end.boundingBox(); await slow(page); await end.dblclick();
  const works = button(page, 'Please wait…'); await expect(works).toBeVisible({ timeout: 300 }); await expect(works).toBeDisabled(); expect((await works.boundingBox())!.y).toBe(box!.y); expect((await works.boundingBox())!.height).toBe(box!.height);
  await expect(page.getByText('Review Beginners', { exact: true })).toBeVisible({ timeout: SLOW + 700 }); expect(await calls(page, 'end_class')).toBe(1);
});
test('End class that is refused says so, and can be tapped again', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: { ...running(), 'rpc end_class': [{ refuse: { message: 'Fictional' } }] } as Any }); await button(page, 'End class').click(); await expect(page.getByTestId('v6-toast')).toBeVisible(); await expect(button(page, 'End class')).toBeEnabled();
});
/** Where "Back to Home" stood, in every frame since Sent opened. */
const places = (page: Page) => page.evaluate(() => { const w = window as Any; w.__at = []; const look = () => { const b = document.querySelector('[data-testid="v6-sent"]') && [...document.querySelectorAll('[role="button"],button')].find(e => e.textContent === 'Back to Home'); if (b) { const y = Math.round(b.getBoundingClientRect().top); if (w.__at.at(-1) !== y) w.__at.push(y); } requestAnimationFrame(look); }; look(); });
for (const [what, held] of [['every family connected', 0], ['one family not connected yet', 1], ['two', 2]] as const) test(`Sent to parents: the buttons stand still from the start, ${what}`, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); const data = people(SUBJECTS[0]); (data.families as Any[]).forEach((f, i) => { f.status = i < held ? 'invited' : 'connected'; });
  await signIn(page, SUBJECTS[0], { data }); await tab(page, 'Feedback'); await button(page, 'Steady').click(); await button(page, 'Preview message').click(); await expect(button(page, 'Approve and send')).toBeVisible(); await slow(page); await places(page); await button(page, 'Approve and send').click();
  await expect(page.getByTestId('v6-sent')).toBeVisible({ timeout: 20_000 }); await expect(page.getByTestId('v6-sent-room')).toHaveCount(0, { timeout: 10_000 }); await page.waitForTimeout(SLOW * 2);
  await expect(page.getByText('Your teaching rhythm', { exact: true })).toBeVisible(); await expect(page.getByText(/not connected yet/)).toHaveCount(held ? 1 : 0); expect((await page.evaluate(() => (window as Any).__at)).length).toBe(1);
});
test('after another coach signs in on this phone, nothing of the first is on Home or in Feedback', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: running() }); await go(page, 'Feedback'); await expect(page.getByTestId('v6-feedback')).toBeVisible(); await page.evaluate(() => { (window as Any).__data.batches[0].name = 'Second academy'; });
  await button(page, 'Menu').click(); await button(page, /Settings/).click(); await button(page, 'Sign out').first().click(); const sure = page.getByRole('button', { name: /^Sign out/ }); if (await sure.count()) await sure.last().click({ timeout: 2000 }).catch(() => undefined); // no question comes when nothing waits: the button may just be going
  await button(page, 'I already have an account').click(); await slow(page); await watch(page); await page.evaluate(() => { const w = window as Any; w.__old = 0; const look = () => { if (document.body.innerText.includes('Beginners')) w.__old++; requestAnimationFrame(look); }; look(); });
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await button(page, 'Sign in').click(); await expect(page.getByText('Second academy').first()).toBeVisible({ timeout: 25_000 }); expect(await page.evaluate(() => (window as Any).__old)).toBe(0);
});
test('messages sent from Home do not stand there again on the way back from Sent', async ({ page }) => {
  const draft = { id: 'd1', academy_id: 'academy-test', voice_note_id: 'n1', voice_notes: { batch_id: (people(SUBJECTS[0]).batches as Any[])[0].id }, voice_draft_items: [{ id: 'i1', student_id: null, text: 'The group worked well.', status: 'pending', scope: 'batch', name_unclear: false, flag_category: null }] };
  await signIn(page, SUBJECTS[0], { data: people(SUBJECTS[0], { class_sessions: SESSIONS.slice(0, 4), voice_drafts: [draft] }) }); await button(page, 'Approve and send all').click(); await expect(page.getByTestId('v6-sent')).toBeVisible();
  await slow(page); await page.evaluate(() => { const w = window as Any; w.__old = 0; const look = () => { if (document.querySelector('[data-testid="v6-today"]')?.textContent?.includes('The group worked well.')) w.__old++; requestAnimationFrame(look); }; look(); });
  await button(page, 'Back to Home').click(); await expect(page.getByTestId('v6-today')).toBeVisible(); await page.waitForTimeout(4000); await expect(page.getByTestId('v6-loading')).toHaveCount(0); expect(await page.evaluate(() => (window as Any).__old)).toBe(0);
});
