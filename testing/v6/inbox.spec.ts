// V6-SCR-45, route `inbox`: enquiries from the coach's page. A reply or an invitation is read and approved by the coach before anything opens.
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, button, calls, fits, openMenu, openToday, same, type Data, type Subject } from './w6-support';

const row = (over: object = {}) => ({ id: 'r1', child_name: 'Priya’s child', guardian_phone: '9876543210', note: 'Is there a trial class on Saturday?', status: 'new', created_at: '2026-12-20T10:00:00Z', child_age: 6, parent_first_name: 'Priya', ...over });
const NEW = 'visitor_requests';
async function open(page: Page, who: Subject = SUBJECTS[0], rows: unknown = [row()], more: Data = {}) {
  await page.addInitScript(() => { (window as any).__opened = []; window.open = ((u: string) => { (window as any).__opened.push(String(u)); return null; }) as never; });
  await openToday(page, who, { ...more, tables: { [NEW]: rows as unknown[] }, rpcs: { mark_visitor_request_seen: true } });
  await openMenu(page); await button(page, /Enquiries/).click(); await expect(page.getByTestId('v6-inbox')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
}
const opened = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).__opened);
/** The app reads new and answered ones apart; the shared fixture gives both the same rows, so the answered ones are taken out here. */
test.beforeEach(async ({ page }) => page.addInitScript(() => { const w = window as any, once = () => { const inner = w.fetch; w.fetch = async (i: any, n: any) => { const u = String(i?.url ?? i), r = await inner(i, n), want = /visitor_requests\?.*status=eq\.(\w+)/.exec(u)?.[1]; if (!want || !r.ok) return r; const d = await r.json(); return new Response(JSON.stringify(Array.isArray(d) ? d.filter((x: any) => x.status === want) : d), { status: 200, headers: { 'Content-Type': 'application/json' } }); }; }; setTimeout(once, 0); }));

for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, who);
  await page.evaluate(() => document.querySelectorAll('[data-testid=v6-inbox] [role=button]').forEach(b => { if (/^(Reply to|Invite|Remove the enquiry from) Priya/.test(b.getAttribute('aria-label') ?? '')) b.removeAttribute('aria-label'); })); // spoken names say whom; V6 has none
  await same(page, browser, info, 'inbox', who, { state: `S.enq=['Priya (parent)']`, added: 'Remove' });
});
test('none yet: V6’s empty card leads to the page', async ({ page, browser }, info) => {
  await open(page, SUBJECTS[0], []); await same(page, browser, info, 'inbox', SUBJECTS[0], { state: 'S.enq=[]' });
  await button(page, 'See my page').click(); await expect(page.getByTestId('v6-inbox')).toHaveCount(0);
});
test('Reply: the coach changes and approves the words, then they are copied and the enquiry is marked answered', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page); await button(page, 'Reply to Priya').click(); const sheet = page.getByTestId('v6-sheet');
  await expect(sheet).toContainText('Child’s age: 6 · +919876543210'); await expect(sheet).toContainText('You approve before it’s sent');
  const words = page.getByLabel('Your message', { exact: true }); await expect(words).toHaveValue('Hello Priya, thank you for your interest in my Drawing classes. When is a good time to talk?'); expect(await opened(page)).toEqual([]);
  await words.fill('Hello Priya, yes, 4 PM.'); await button(page, 'Approve and copy').click(); await expect(sheet).toHaveCount(0); await expect(page.getByText('Copied. Paste it in your chat with them')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Hello Priya, yes, 4 PM.'); expect(await opened(page)).toEqual([]);
  await expect.poll(async () => (await calls(page)).filter(c => c[0] === 'mark_visitor_request_seen')).toEqual([['mark_visitor_request_seen', { target_request: 'r1' }]]);
});
test('words the coach typed are not lost on Back without a question; an untouched draft closes at once (QA-DEF-14203)', async ({ page }) => {
  await open(page); await button(page, 'Reply to Priya').click(); await page.goBack(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); await expect(page.getByTestId('v6-inbox')).toBeVisible();
  await button(page, 'Reply to Priya').click(); const words = page.getByLabel('Your message', { exact: true }); await words.fill('Hello Priya, yes, 4 PM.');
  await page.goBack(); await expect(page.getByText('Leave without saving?', { exact: true })).toBeVisible(); await button(page, 'Keep editing').click(); await expect(words).toHaveValue('Hello Priya, yes, 4 PM.');
  await page.goBack(); await expect(page.getByText('Leave without saving?', { exact: true })).toBeVisible(); await button(page, 'Leave').click(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0);
});
// The course's own answer is a draft: the coach reads it, changes it and sends it (V6-R-31).
for (const [i, [note, answer]] of ([['What should we buy?', 'Plain paper, two pencils, an eraser and crayons are enough to begin.'], ['We speak another language at home. Does that matter?', 'No. Listening for sounds works in any language, and stories in your own language help too.'], ['What should they wear?', 'Close-fitting comfortable clothes, bare feet or grip socks, hair tied back, and no jewellery or belts.'], ['Do you teach heading?', 'No. The ball stays on the ground and there is no slide tackling. Children learn control, passing and kind play first.']] as const).entries()) test(`a question the course knows brings its answer as the coach’s draft, ${SUBJECTS[i].id}`, async ({ page }) => {
  await open(page, SUBJECTS[i], [row({ note })]); await button(page, 'Reply to Priya').click(); const sheet = page.getByTestId('v6-sheet'), words = page.getByLabel('Your message', { exact: true });
  await expect(words).toHaveValue(`Hello Priya, thank you for your question. ${answer}`); await expect(sheet.getByText(/^Draft content/)).toHaveCount(i > 1 ? 1 : 0); // sport nobody qualified has read yet
  await words.fill('Hello Priya, my own words.'); await expect(words).toHaveValue('Hello Priya, my own words.'); expect((await calls(page)).filter(c => c[0].startsWith('mark_visitor'))).toEqual([]);
  await button(page, 'Not now').click(); await button(page, 'Invite Priya to connect').click(); await expect(page.getByLabel('Your message', { exact: true })).not.toHaveValue(new RegExp(answer.slice(0, 20)));
});
test('a coach of two subjects gets V6’s ordinary draft: the enquiry does not say which class it is about', async ({ page }) => {
  await open(page, SUBJECTS[0], [row({ note: 'What should we buy?' })], { expertise: ['drawing', 'chess'] }); await button(page, 'Reply to Priya').click(); await expect(page.getByLabel('Your message', { exact: true })).toHaveValue(/^Hello Priya, thank you for your interest/);
});
test('Not now sends and marks nothing', async ({ page }) => {
  await open(page); await button(page, 'Invite Priya to connect').click(); await expect(page.getByTestId('v6-sheet')).toContainText('Invite ready for your approval');
  await expect(page.getByLabel('Your message', { exact: true })).toHaveValue(/^Hello Priya, you are welcome to join me on Parent Plus.*\/parent$/);
  await button(page, 'Not now').click(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); expect(await opened(page)).toEqual([]); expect((await calls(page)).filter(c => c[0].startsWith('mark_visitor'))).toEqual([]);
});
test('an earlier request with a child’s name: the name never enters the message; a call is always offered', async ({ page }) => {
  await open(page, SUBJECTS[0], [row({ child_name: 'Fictional Kabir', parent_first_name: null, note: null }), row({ id: 'r2', guardian_phone: '08012345678', parent_first_name: 'Asha' })]);
  await button(page, 'Reply to Fictional Kabir').click(); await expect(page.getByLabel('Your message', { exact: true })).toHaveValue(/^Hello, thank you/); await button(page, 'Not now').click();
  await button(page, 'Reply to Asha').click(); await expect(button(page, 'Call 08012345678')).toBeVisible();
});
test('a failed read says so and Try again recovers', async ({ page }) => {
  await open(page, SUBJECTS[0], { fail: 500 }); await expect(page.getByTestId('v6-error')).toBeVisible();
  await page.evaluate(r => { (window as any).__data.tables.visitor_requests = [r]; }, row()); await button(page, 'Try again').click(); await expect(page.getByText('Priya (parent)', { exact: true })).toBeVisible();
});
for (const [size, width] of [['S', 390], ['L', 320], ['L', 430]] as const) test(`${size} text, ${width} wide: nothing is cut`, async ({ page }) => { await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[1], [row()], { size }); await fits(page, 'inbox'); });
// P280 finding 18: junk can be taken off the list.
const gone = async (page: Page) => (await calls(page)).filter(c => c[0] === 'v6_dismiss_enquiry');
test('Remove asks first; Keep it changes nothing; Remove takes the row away and sends nothing to anybody', async ({ page }) => {
  await open(page, SUBJECTS[0], [row({ parent_first_name: 'Junk' }), row({ id: 'r2', parent_first_name: 'Asha' })]); await page.evaluate(() => { (window as any).__data.rpcs.v6_dismiss_enquiry = true; });
  await button(page, 'Remove the enquiry from Junk').click(); await expect(page.getByTestId('v6-sheet')).toContainText('Nothing is sent to them'); await button(page, 'Keep it').click(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); expect(await gone(page)).toEqual([]);
  await button(page, 'Remove the enquiry from Junk').click(); await page.evaluate(() => { const t = (window as any).__data.tables; t.visitor_requests = t.visitor_requests.slice(1); }); await button(page, 'Remove').click();
  await expect(page.getByText('Junk (parent)', { exact: true })).toHaveCount(0); await expect(page.getByText('Asha (parent)', { exact: true })).toBeVisible(); expect(await gone(page)).toEqual([['v6_dismiss_enquiry', { target_request: 'r1' }]]); expect(await opened(page)).toEqual([]);
});
test('a removal that fails keeps the row and says so', async ({ page }) => {
  await open(page); await page.evaluate(() => { (window as any).__data.rpcs.v6_dismiss_enquiry = { fail: 500 }; });
  await button(page, 'Remove the enquiry from Priya').click(); await button(page, 'Remove').click(); await expect(page.getByText('This enquiry is still in your list. It could not be removed.', { exact: true })).toBeVisible(); await expect(page.getByText('Priya (parent)', { exact: true })).toBeVisible();
});
test('QA-DEF-14202: two quick taps open a sheet and leave it open, and press nothing in it; a tap beside it closes it afterwards', async ({ page }) => {
  await open(page); const sheet = page.getByTestId('v6-sheet'), before = (await calls(page)).length;
  for (const [name, gap] of [['Reply to Priya', 40], ['Reply to Priya', 200], [/^Remove the enquiry from Priya/, 120]] as const) {
    const box = (await button(page, name).boundingBox())!, [x, y] = [box.x + box.width / 2, box.y + box.height / 2]; await page.mouse.click(x, y); await page.waitForTimeout(gap); await page.mouse.click(x, y);
    await page.waitForTimeout(700); await expect(sheet).toBeVisible(); await page.mouse.click(195, 30); await expect(sheet).toHaveCount(0);
  }
  expect((await calls(page)).length).toBe(before);
});
