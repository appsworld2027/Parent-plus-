// Feedback, To parents: a recording that runs or waits keeps the page it was made on (QA-DEF-15096), and an administrator starts with no coach's class (QA-DEF-15095). Found by P431 on #968. Fictional data only.
import { expect, test, type Page } from '@playwright/test';
import { BATCH, KID, SESSIONS, SUBJECTS, at, button, people, sent, signIn, tab, uuid, type Setup } from './studentsBackend';
test.use({ permissions: ['microphone'], launchOptions: { args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'], executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH } });
const WHO = SUBJECTS[0], ADV = uuid(32), WAITS = 'Your recording waits here. Tap to turn it into words.', NONE = 'No class of your own yet', heard = 'Mira did really well today.';
const early = { ...SESSIONS[4], id: uuid(70), batch_id: ADV, starts_at: at('2026-12-23', '17:25'), ends_at: at('2026-12-23', '18:25') };
/** Beginners, and Advanced (Rohan), which was just started. */
const two = (extra: object = {}) => { const p = people(WHO); return { ...p, batches: [{ ...(p.batches![0] as object), id: ADV, name: 'Advanced' }, p.batches![0]], class_sessions: [...SESSIONS, early], class_runs: [{ session_id: early.id, started_at: at('2026-12-23', '17:19'), ended_at: null }], enrolments: [...p.enrolments!, { id: uuid(300), student_id: KID(5), batch_id: ADV, starts_on: '2026-01-01', ends_on: null }], ...extra }; };
const other = (...batch_ids: string[]) => ({ academy_staff: [{ user_id: 'other', role: 'coach', batch_ids, granted_at: null }] });
const about = (page: Page, name: string) => page.getByText(new RegExp(`^${name} · |^${name}$`)), waits = (page: Page) => page.getByText(WAITS, { exact: true });
const now = (page: Page, data: object) => page.evaluate(d => { Object.assign((window as any).__data, d); }, data as any);
const talk = async (page: Page, setup: Setup = { data: people(WHO, { 'fn review-words': [{ text: heard, parts: [{ at: 0, text: heard }] }] }) }) => { await signIn(page, WHO, setup); await tab(page, 'Feedback'); await button(page, '🎙 Voice').click(); await button(page, 'Record feedback').click(); await expect(button(page, 'Stop recording')).toBeVisible(); await page.waitForTimeout(400); };
const off = (page: Page) => page.context().setOffline(true), back = async (page: Page) => { await page.context().setOffline(false); await page.waitForTimeout(3500); };
const waiting = async (page: Page) => { await talk(page); await off(page); await button(page, 'Stop recording').click(); await expect(waits(page)).toBeVisible(); };

test('a recording waits and another coach takes on the class: it stays, becomes words, and the words stay on the page they were said on', async ({ page }) => {
  await waiting(page); await now(page, other(BATCH)); await back(page); await expect(waits(page)).toBeVisible(); await expect(about(page, 'Beginners').first()).toBeVisible();
  await button(page, WAITS).click(); await expect(page.getByText(`“${heard}”`, { exact: true })).toBeVisible(); expect(await sent(page, 'review-words')).not.toEqual([]); await off(page); await page.waitForTimeout(300); await back(page); await expect(page.getByText(`“${heard}”`, { exact: true })).toBeVisible();
  await button(page, 'Preview message').click(); await expect(page.getByText(/did really well today/).first()).toBeVisible();
});
test('a recording waits and a second own class begins: the recording and its class stay', async ({ page }) => { await waiting(page); await now(page, two()); await back(page); await expect(waits(page)).toBeVisible(); await expect(about(page, 'Beginners').first()).toBeVisible(); await expect(about(page, 'Advanced')).toHaveCount(0); });
test('a recording waits and the lists cannot be read when the connection is back: it stays', async ({ page }) => { await waiting(page); await page.evaluate(() => { (window as any).__broken = ['academy_staff', 'batches', 'students', 'enrolments']; }); await back(page); await expect(waits(page)).toBeVisible(); });
test('the coach still speaks when another coach takes on the class: the recording runs on and becomes words', async ({ page }) => {
  await talk(page); await now(page, other(BATCH)); await off(page); await page.waitForTimeout(300); await back(page); await expect(button(page, 'Stop recording')).toBeVisible(); await button(page, 'Stop recording').click(); await expect(page.getByText(`“${heard}”`, { exact: true })).toBeVisible();
});
test('without a recording the page follows the list, also after one was given up by leaving Voice', async ({ page }) => {
  await waiting(page); await button(page, '⌨ Type').click(); await now(page, other(BATCH)); await back(page); await expect(page.getByText(NONE, { exact: true })).toBeVisible(); await expect(about(page, 'Beginners')).toHaveCount(0);
});
// As the database answers (academy_staff_read): an administrator reads at most their own line, never who the coaches are.
for (const [what, lines] of [['no line', []], ['only their own line', [{ user_id: 'me', role: 'admin', batch_ids: [], granted_at: null }]]] as [string, object[]][]) test(`an administrator, given ${what} of the staff list, starts with no class, and reaches a family through the child`, async ({ page }) => {
  await signIn(page, WHO, { role: 'admin', data: two({ academy_staff: lines, 'rpc staff_role': ['admin'] }) }); await tab(page, 'Feedback'); await expect(page.getByText(NONE, { exact: true })).toBeVisible(); await expect(about(page, 'Advanced')).toHaveCount(0); await expect(about(page, 'Beginners')).toHaveCount(0);
  await button(page, 'Open Students').click(); await page.getByText('Aarav', { exact: true }).first().click(); await page.locator('main').getByRole('button', { name: /^(?!Feedback$).*feedback/i }).first().click(); await expect(about(page, 'Beginners').first()).toBeVisible(); await expect(button(page, 'Aarav')).toHaveAttribute('aria-pressed', 'true');
});
