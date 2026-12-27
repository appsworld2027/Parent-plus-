// V6-SCR-45, route `inbox`: enquiries from the coach's page. A reply or an invitation is read and approved by the coach before anything opens.
import { expect, test, type Page } from '@playwright/test';
import { SUBJECTS, button, calls, fits, openMenu, openToday, same, type Data, type Subject } from './w6-support';

const row = (over: object = {}) => ({ id: 'r1', child_name: 'Priya’s child', guardian_phone: '9876543210', note: 'Is there a trial class on Saturday?', status: 'new', created_at: '2026-12-20T10:00:00Z', child_age: 6, parent_first_name: 'Priya', ...over });
const NEW = 'visitor_requests', NONE_SAID = { scripts: [], said: [] }; // the database's answer when the coach has written no name in another language; no answer at all stops a reply (QA-DEF-13781)
async function open(page: Page, who: Subject = SUBJECTS[0], rows: unknown = [row()], more: Data = {}) {
  await page.addInitScript(() => { (window as any).__opened = []; window.open = ((u: string) => { (window as any).__opened.push(String(u)); return null; }) as never; });
  await openToday(page, who, { ...more, tables: { [NEW]: rows as unknown[] }, rpcs: { mark_visitor_request_seen: true, v6_child_spellings: NONE_SAID, ...more.rpcs } });
  await openMenu(page); await button(page, /Enquiries/).click(); await expect(page.getByTestId('v6-inbox')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0);
}
const opened = (page: Page): Promise<string[]> => page.evaluate(() => (window as any).__opened);
/** The app reads new and answered ones apart; the shared fixture gives both the same rows, so the answered ones are taken out here. */
test.beforeEach(async ({ page }) => page.addInitScript(() => { const w = window as any, once = () => { const inner = w.fetch; w.fetch = async (i: any, n: any) => { const u = String(i?.url ?? i), r = await inner(i, n), want = /visitor_requests\?.*status=eq\.(\w+)/.exec(u)?.[1]; if (!want || !r.ok) return r; const d = await r.json(); return new Response(JSON.stringify(Array.isArray(d) ? d.filter((x: any) => x.status === want) : d), { status: 200, headers: { 'Content-Type': 'application/json' } }); }; }; setTimeout(once, 0); }));

for (const who of SUBJECTS) test(`matches V6, ${who.id}`, async ({ page, browser }, info) => {
  await open(page, who);
  await page.evaluate(() => document.querySelectorAll('[data-testid=v6-inbox] [role=button]').forEach(b => { if (/^(Reply to|Invite to connect,|Remove the enquiry from) Priya/.test(b.getAttribute('aria-label') ?? '')) b.removeAttribute('aria-label'); })); // spoken names say whom; V6 has none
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
  // A person's Back: one step from where the app is. page.goBack() first reads the history and then goes to that entry; with the app's own step back in between, that is the page already shown, and nothing happens.
  await page.evaluate(() => history.back()); await expect(page.getByText('Leave without saving?', { exact: true })).toBeVisible(); await button(page, 'Leave').click(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0);
});
// V6-R-26 on the way to somebody who is no family here (QA-DEF-13781). Children of this academy: Aarav, Mira S, Mira K, Kabir, Diya, Rohan.
const YES = 'Approve and copy', copied = (page: Page) => page.evaluate(() => navigator.clipboard.readText());
for (const [kind, opens] of [['Reply', 'Reply to Priya'], ['Invite', 'Invite to connect, Priya']] as const) test(`${kind}: a child of the academy is not named to a stranger`, async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await open(page); await page.evaluate(() => navigator.clipboard.writeText('before')); await button(page, opens).click(); const words = page.getByLabel('Your message', { exact: true }), sheet = page.getByTestId('v6-sheet');
  await words.fill('Hello Priya, Kabir and Rohan love this class.'); await expect(sheet.getByText('This person is not one of your families yet', { exact: false })).toBeVisible(); await expect(sheet).toContainText('“Kabir”'); await expect(button(page, YES)).toBeDisabled();
  await words.fill('Hello Priya, everybody loves this class.'); await expect(button(page, YES)).toBeEnabled(); await button(page, YES).click(); await expect(sheet).toHaveCount(0); expect(await copied(page)).toBe('Hello Priya, everybody loves this class.');
});
test('Reply: a word that looks like a child’s name is asked about once, on the button; "Yes" stops it, "No" lets it go', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await open(page); await page.evaluate(() => navigator.clipboard.writeText('before')); await button(page, 'Reply to Priya').click(); const words = page.getByLabel('Your message', { exact: true }), sheet = page.getByTestId('v6-sheet'), ask = sheet.getByText('Is “Rohanbhai” another child’s name?', { exact: false });
  await words.fill('Hello Priya, Rohanbhai says hello.'); await expect(ask).toHaveCount(0); await button(page, YES).click(); await expect(ask).toBeVisible(); await expect(sheet).toBeVisible(); expect(await copied(page)).toBe('before');
  await button(page, 'Yes').click(); await expect(button(page, YES)).toBeDisabled(); await button(page, 'No, not another child').click(); await button(page, YES).click(); await expect(sheet).toHaveCount(0); expect(await copied(page)).toBe('Hello Priya, Rohanbhai says hello.');
});
test('Reply: the child the parent asks about may be named, after a question when a child here has that name', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await open(page, SUBJECTS[0], [row({ note: 'Is there a place for my daughter Diya?' })]); await button(page, 'Reply to Priya').click(); await page.getByLabel('Your message', { exact: true }).fill('Hello Priya, Diya can come on Monday.');
  await button(page, YES).click(); await expect(page.getByText('Is “Diya” another child’s name?', { exact: false })).toBeVisible(); await button(page, 'No, not another child').click(); await button(page, YES).click(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); expect(await copied(page)).toBe('Hello Priya, Diya can come on Monday.');
});
test('Reply: when the list of children cannot be read nothing goes, and the coach reads why', async ({ page, context }) => {
  await openToday(page, SUBJECTS[0], { tables: { [NEW]: [row()] }, rpcs: { mark_visitor_request_seen: true, v6_child_spellings: NONE_SAID } }); await page.evaluate(() => { (window as any).__data.tables.students = { fail: 500 }; });
  await openMenu(page); await button(page, /Enquiries/).click(); await context.grantPermissions(['clipboard-read', 'clipboard-write']); await button(page, 'Reply to Priya').click(); const line = page.getByText('We could not read your list of children, so the names in this message are not checked.', { exact: false });
  await expect(line).toBeVisible(); await expect(button(page, YES)).toBeDisabled(); await page.evaluate(() => { (window as any).__data.tables.students = [{ id: 'k1', name: 'Kabir', archived_at: null }]; }); await button(page, 'Try again').click(); await expect(line).toHaveCount(0); await button(page, YES).click(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0);
});
test('Reply: names nobody wrote in the coach’s language are said before the button', async ({ page }) => {
  await open(page, SUBJECTS[0], [row()], { rpcs: { v6_child_spellings: { scripts: ['devanagari'], said: [] } } }); await button(page, 'Reply to Priya').click(); await page.getByLabel('Your message', { exact: true }).fill('नमस्ते Priya, सोमवार को आइए।');
  await expect(page.getByTestId('v6-sheet').getByText('We could not check these names in your language:', { exact: false })).toBeVisible(); await expect(button(page, YES)).toBeEnabled();
});
test('Reply: the coach’s own spelling of a name counts, also when it comes late', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await openToday(page, SUBJECTS[0], { tables: { [NEW]: [row()] }, rpcs: { v6_child_spellings: { scripts: ['devanagari'], said: [{ student: 'k5', script: 'devanagari', written: 'गोलू' }] } } });
  await page.evaluate(() => { navigator.clipboard.writeText('before'); const inner = window.fetch; window.fetch = async (i: any, o?: any) => { if (String(i?.url ?? i).endsWith('/rpc/v6_child_spellings')) await new Promise(r => setTimeout(r, 3000)); return inner(i, o); }; });
  await openMenu(page); await button(page, /Enquiries/).click(); await button(page, 'Reply to Priya').click(); await page.getByLabel('Your message', { exact: true }).fill('नमस्ते, गोलू को यह बहुत पसंद है।'); await button(page, YES).click();
  await expect(page.getByTestId('v6-sheet').getByText('This person is not one of your families yet', { exact: false })).toBeVisible(); await expect(button(page, YES)).toBeDisabled(); expect(await copied(page)).toBe('before');
});
const SAID = { scripts: ['devanagari'], said: [{ student: 'k5', script: 'devanagari', written: 'गोलू' }] }, UNREAD = 'We could not read how the children’s names are written in your language, so the names in this message are not checked.';
/** Answers of one request that come after `ms`; window.__slow changes it. */
const slowly = (page: Page, part: string, ms: number) => page.evaluate(([part, ms]) => { const w = window as any, inner = w.fetch; w.__slow = ms; w.fetch = async (i: any, o?: any) => { if (String(i?.url ?? i).includes(part as string)) await new Promise(r => setTimeout(r, w.__slow)); return inner(i, o); }; }, [part, ms] as const);
for (const [kind, opens, how] of [['Reply', 'Reply to Priya', 'fail'], ['Invite', 'Invite to connect, Priya', 'late']] as const) test(`${kind}: when the coach’s spellings ${how === 'fail' ? 'cannot be read' : 'come too late'} nothing goes, the coach reads why, and Try again repairs it`, async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await openToday(page, SUBJECTS[0], { tables: { [NEW]: [row()] }, rpcs: { mark_visitor_request_seen: true, v6_child_spellings: how === 'fail' ? { fail: 500 } : SAID } });
  await page.evaluate(() => navigator.clipboard.writeText('before')); if (how === 'late') await slowly(page, '/rpc/v6_child_spellings', 20_000);
  await openMenu(page); await button(page, /Enquiries/).click(); await button(page, opens).click(); const sheet = page.getByTestId('v6-sheet'), words = page.getByLabel('Your message', { exact: true }), line = sheet.getByText(UNREAD, { exact: true });
  await words.fill('नमस्ते, गोलू को यह बहुत पसंद है।'); await button(page, YES).click(); await expect(line).toBeVisible(); await expect(button(page, YES)).toBeDisabled(); expect(await copied(page)).toBe('before');
  await page.evaluate(said => { (window as any).__data.rpcs.v6_child_spellings = said; (window as any).__slow = 0; }, SAID);
  if (how === 'late') { await button(page, 'Try again').click(); await expect(button(page, YES)).toBeDisabled(); await expect(line).toBeVisible(); return; } // the first request is still on its way: two screens share one
  await button(page, 'Try again').click(); await expect(line).toHaveCount(0); await expect(sheet.getByText('This person is not one of your families yet', { exact: false })).toBeVisible(); await expect(words).toHaveValue('नमस्ते, गोलू को यह बहुत पसंद है।');
  await words.fill('Hello Priya, see you on Monday.'); await button(page, YES).click(); await expect(sheet).toHaveCount(0); expect(await copied(page)).toBe('Hello Priya, see you on Monday.');
});
test('Reply: left while the names are still read, nothing is copied and the enquiry stays unanswered', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await openToday(page, SUBJECTS[0], { tables: { [NEW]: [row()] }, rpcs: { mark_visitor_request_seen: true, v6_child_spellings: SAID } });
  await page.evaluate(() => navigator.clipboard.writeText('before')); await slowly(page, '/rpc/v6_child_spellings', 4000);
  await openMenu(page); await button(page, /Enquiries/).click(); await button(page, 'Reply to Priya').click(); await page.waitForTimeout(1500); const before = await button(page, YES).boundingBox(); await button(page, YES).click(); await expect(page.getByText('Checking the children’s names…', { exact: true })).toBeVisible();
  expect((await button(page, YES).boundingBox())!.y).toBeCloseTo(before!.y, 0); // no other button comes under the finger (QA-DEF-13793)
  await expect(page.getByLabel('Your message', { exact: true })).not.toBeEditable(); // the words as at the tap go, so none can be typed that would be lost
  await button(page, 'Not now').click(); await expect(page.getByTestId('v6-sheet')).toHaveCount(0); await page.waitForTimeout(3500);
  expect(await copied(page)).toBe('before'); expect((await calls(page)).filter(c => c[0] === 'mark_visitor_request_seen')).toEqual([]); await expect(page.getByText('Copied. Paste it in your chat with them')).toHaveCount(0);
});
test('Reply: while the list of children is still read, the coach reads why the button waits (QA-DEF-13792)', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { tables: { [NEW]: [row()] }, rpcs: { mark_visitor_request_seen: true, v6_child_spellings: NONE_SAID } }); await page.evaluate(() => { (window as any).__data.tables.students = { fail: 500 }; }); await slowly(page, '/students', 4000);
  await openMenu(page); await button(page, /Enquiries/).click(); await button(page, 'Reply to Priya').click(); const wait = page.getByText('Checking the children’s names…', { exact: true });
  await expect(wait).toBeVisible(); await expect(button(page, YES)).toBeDisabled(); await expect(page.getByText('We could not read your list of children', { exact: false })).toBeVisible({ timeout: 15_000 }); await expect(wait).toHaveCount(0);
});
// The course's own answer is a draft: the coach reads it, changes it and sends it (V6-R-31).
for (const [i, [note, answer]] of ([['What should we buy?', 'Plain paper, two pencils, an eraser and crayons are enough to begin.'], ['We speak another language at home. Does that matter?', 'No. Listening for sounds works in any language, and stories in your own language help too.'], ['What should they wear?', 'Close-fitting comfortable clothes, bare feet or grip socks, hair tied back, and no jewellery or belts.'], ['Do you teach heading?', 'No. The ball stays on the ground and there is no slide tackling. Children learn control, passing and kind play first.']] as const).entries()) test(`a question the course knows brings its answer as the coach’s draft, ${SUBJECTS[i].id}`, async ({ page }) => {
  await open(page, SUBJECTS[i], [row({ note })]); await button(page, 'Reply to Priya').click(); const sheet = page.getByTestId('v6-sheet'), words = page.getByLabel('Your message', { exact: true });
  await expect(words).toHaveValue(`Hello Priya, thank you for your question. ${answer}`); await expect(sheet.getByText(/^Draft content/)).toHaveCount(i > 1 ? 1 : 0); // sport nobody qualified has read yet
  await words.fill('Hello Priya, my own words.'); await expect(words).toHaveValue('Hello Priya, my own words.'); expect((await calls(page)).filter(c => c[0].startsWith('mark_visitor'))).toEqual([]);
  await button(page, 'Not now').click(); await button(page, 'Invite to connect, Priya').click(); await expect(page.getByLabel('Your message', { exact: true })).not.toHaveValue(new RegExp(answer.slice(0, 20)));
});
test('a coach of two subjects gets V6’s ordinary draft: the enquiry does not say which class it is about', async ({ page }) => {
  await open(page, SUBJECTS[0], [row({ note: 'What should we buy?' })], { expertise: ['drawing', 'chess'] }); await button(page, 'Reply to Priya').click(); await expect(page.getByLabel('Your message', { exact: true })).toHaveValue(/^Hello Priya, thank you for your interest/);
});
test('Not now sends and marks nothing', async ({ page }) => {
  await open(page); await button(page, 'Invite to connect, Priya').click(); await expect(page.getByTestId('v6-sheet')).toContainText('Invite ready for your approval');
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
