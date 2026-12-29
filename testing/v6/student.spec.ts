// V6-SCR-27 Student compared with the locked prototype, and its rules. V6-ACT-49.
import { expect, test, type Browser, type Page } from '@playwright/test';
import type { ClassMemoryRow, NoteLineOut } from '../../src/contracts/classReview';
import { klass, line } from './memoryRows';
import { BATCH, KID, SESSIONS, uuid, SIZES, SUBJECTS, button, cutOff, people, same, sent, signIn, tab, v6On, type Data, type Setup, type Who } from './studentsBackend';

const seen = (who: Who) => people(who, { feedback_facts: [{ student_id: KID(0), skills: NOTED(who), milestone: who.mile, recorded_at: '2026-12-21T12:00:00Z' }, { student_id: KID(1), skills: ['Confidence'], milestone: 'Another child', recorded_at: '2026-12-22T12:00:00Z' }] });
const NOTED = (who: Who) => [who.skills[0], ...who.skills.slice(-2)];
const open = async (page: Page, who: Who = SUBJECTS[0], setup: Setup = {}) => { await signIn(page, who, { data: seen(who), ...setup }); await tab(page, 'Students'); await page.getByText(who.kids[0], { exact: true }).click(); await expect(page.getByTestId('v6-student')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
/** The Parent card stands under Next steps, as V6.6 draws it. */
const toParent = (page: Page) => button(page, 'Next steps').click(), parentCard = (page: Page) => button(page, /Connect Aarav’s parent$/);

/** What V6.6 draws, told by V6.6 itself: its four earlier classes on this class's own dates, and the same notes for the app. `kid`: whose page. */
const DAYS = [2, 9, 16, 21], AGREED = { photos: true, videos: true, ai_notes: false };
const cap = (s: string | null) => s && s[0].toUpperCase() + s.slice(1), history = (who: Who, notes: any[][]): ClassMemoryRow[] => notes.map((list, i) => klass(SESSIONS[i], { notes: list.filter(n => n.sec !== 'you').map(n => line({ section: n.sec === 'stu' ? 'student' : n.sec, student: n.k ? KID((who.kids as readonly string[]).indexOf(n.k)) : null, student_name: n.k ?? null, body: n.t, quote: n.q ?? null, source: n.src === 'idea' ? 'ai_idea' : 'said', activity_key: n.an ?? n.act?.name ?? null, activity_name: cap(n.an ?? n.act?.name ?? null), worked: n.act ? n.act.ok : null, skills: (n.sig ?? []).map(([skill, value]: [string, 'up' | 'work']) => ({ pack: who.id, skill, value })) })) }));
const v6Of = async (browser: Browser, who: Who, state: string) => { const v6 = await v6On(browser, who, 'student', `{const f=sampleHist;sampleHist=()=>f().map((r,i)=>({...r,n:${JSON.stringify(DAYS)}[i]}))};${ROWS}${state}`); return { v6, notes: await v6.evaluate(() => (window as any).eval('HIST().map(r=>r.notes.map(n=>({...n,an:(n.an||n.act)&&aName(n.an||n.act.name)})))')) as any[][] }; };
/** The name row (05-DECISIONS section 7) and the doors to kept screens (section 1, ruling 3) stand below everything V6 draws. They make the page longer, and a page that scrolls is drawn closer (V6-R-73): so V6 is given the same four rows, in its own card, and does the same. */
const ROWS = `SC.student=(f=>()=>f().replace(/<\\/div>$/,${JSON.stringify(['Correct the name', 'Safety card', 'Pause, move or leave a class', 'Families connected'].map((x, i) => `<button class="c"${i === 3 ? ' style="margin-bottom:0"' : ''}><div class="nx"><div><h3>${x}</h3></div><span>›</span></div></button>`).join(''))}+'</div>'))(SC.student);`;
/** The Parent card is also the way to invite: V6 draws it but has no place to do it. Only that button is extra, and its words are compared. */
const INVITE = /^Parent, Not connected yet, .* Connect .+’s parent$/;
/** The app folds the exact words away in a button that says so; V6 in a `details`. */
const tidy = (v6: Page, comes: string | null) => v6.evaluate(at => {
  document.querySelectorAll('#p1 .sim,#p1 .rvq').forEach(e => e.remove()); document.querySelectorAll('#p1 summary').forEach(e => { const own = e.querySelector('.rvs')!.textContent!.replace(' ⌄', ''); const skills = [...e.querySelectorAll('.sg')].map(s => `${s.textContent!.replace(/^[▲○]\s*/, '')}, ${s.textContent!.includes('▲') ? 'going well' : 'needs practice'}`); e.setAttribute('aria-label', `${[own, ...skills].join(', ')}. Show the exact words`); });
  for (const e of document.querySelectorAll<HTMLElement>('#p1 .li .m')) if (/Comes up in: /.test(e.textContent!)) { const own = e.textContent!.split('Comes up in: ')[0]; e.textContent = at ? `${own}\nComes up in: ${at}` : own; e.style.whiteSpace = 'pre-line'; } }, comes);
const openChild = async (page: Page, who: Who, name: string, setup: Setup = {}) => { await signIn(page, who, setup); await tab(page, 'Students'); await page.getByText(name, { exact: true }).click(); await expect(page.getByTestId('v6-student')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); };
const memory = (rows: ClassMemoryRow[], more: Data = {}) => ({ data: people(SUBJECTS[0], { 'rpc class_memory': [rows], ...more }) });
for (const who of SUBJECTS) {
  for (const [part, tapped] of [['o', null], ['m', /^Moments \d+$/], ['n', 'Next steps']] as const) test(`${part === 'o' ? 'Overview' : part === 'm' ? 'Moments' : 'Next steps'} matches V6.6, ${who.id}`, async ({ page, browser }, info) => {
    const { v6, notes } = await v6Of(browser, who, `S.hist=true;S.sttab='${part}';`), kid = part === 'n' ? notes[2].find(n => n.sig?.some((s: string[]) => s[1] === 'work')).k : who.kids[0];
    if (kid !== who.kids[0]) await v6.evaluate(k => (window as any).eval(`S.kid=${JSON.stringify(k)};render()`), kid);
    await openChild(page, who, kid, { data: people(who, { 'rpc class_memory': [history(who, notes)], 'rpc class_media_agreements': [who.kids.map((_, i) => ({ student_id: KID(i), ...AGREED }))] }) }); if (tapped) await button(page, tapped).click();
    const comes = part === 'n' ? await page.getByText(/Comes up in: /).textContent({ timeout: 500 }).catch(() => null) : null; // V6's activities are samples; the app names the lesson that looks for the skill (V6-GAP-23)
    await tidy(v6, comes && comes.split('Comes up in: ')[1]); expect(await same(page, v6, 'student', n => info.outputPath(n), [INVITE])).toEqual([]);
  });
  test(`a child nobody mentioned matches V6.6, ${who.id}`, async ({ page, browser }, info) => {
    await openChild(page, who, who.kids[0], { data: people(who) }); expect(await same(page, await v6On(browser, who, 'student', `S.hist=false;${ROWS}`), 'student', n => info.outputPath(n))).toEqual([]);
  });
}
const A = KID(0), say = (body: string, over: Partial<NoteLineOut> = {}) => line({ section: 'student', student: A, student_name: 'Aarav', body, ...over }), skill = (value: 'up' | 'work', name = 'Focus') => [{ pack: 'drawing', skill: name, value }];
test('no other child is named on a child’s page: not in the line, not in the exact words, not in an activity (V6-R-84, V6-GAP-22)', async ({ page }) => {
  const rows = [klass(SESSIONS[0], { notes: [say('Shared the paint with Kabir', { quote: 'Aarav shared the paint with Kabir and Diya', skills: skill('work'), activity_key: 'k', activity_name: 'Rohan’s relay' })] }),
    klass(SESSIONS[3], { notes: [say('Helped Kabeer finish', { quote: 'आरव ने कबीर की मदद की', skills: skill('up') }), line({ section: 'next', body: 'Give Aarav and Rohan more paper' }), say('For another child', { student: KID(3), student_name: 'Kabir' })] })];
  await openChild(page, SUBJECTS[0], 'Aarav', memory(rows)); const none = async () => { await expect(page.getByTestId('v6-student')).toContainText('classmate'); expect(await page.getByTestId('v6-student').innerText()).not.toMatch(/Kabir|Kabeer|Diya|Rohan|कबीर|For another child/); };
  await expect(page.getByText('Then and now · Focus', { exact: false })).toBeVisible(); await button(page, /words/i).first().click(); await none(); await button(page, /^Moments/).click(); await none(); await button(page, 'Next steps').click(); await none();
});
test('nothing on the page is a score, a percentage or a count of skills; the old progress card is gone (V6-R-83)', async ({ page }) => {
  const rows = SESSIONS.slice(0, 4).map((s, i) => klass(s, { notes: [say(`Line ${i}`, { skills: skill(i > 1 ? 'up' : 'work') })] })); await openChild(page, SUBJECTS[0], 'Aarav', memory(rows, { feedback_facts: [{ student_id: A, skills: ['Focus'], milestone: 'x', recorded_at: '2026-12-21T12:00:00Z' }] }));
  await expect(page.getByText('Was hard at first, going better in the last 2 classes', { exact: true })).toBeVisible(); for (const part of ['Overview', /^Moments/, 'Next steps']) { await button(page, part).click(); expect(await page.getByTestId('v6-student').innerText()).not.toMatch(/%|growing|\d+ (of|out of) \d+|mastered|rank|score|Progress/i); }
});
test('two classes are too early for a pattern, three are enough (V6-R-82)', async ({ page }) => {
  const rows = [0, 1].map(i => klass(SESSIONS[i], { notes: [say('Unsure', { skills: skill('work') })] })); await openChild(page, SUBJECTS[0], 'Aarav', memory(rows)); await expect(page.getByText('Noted in 2 classes. Too early to see a pattern', { exact: true })).toBeVisible();
});
test('an owner reads whose line a staff coach’s is', async ({ page }) => {
  await openChild(page, SUBJECTS[0], 'Aarav', memory([klass(SESSIONS[3], { mine: false, coach_id: 'other', coach_name: 'Neha', notes: [say('Joined in well')] })])); await expect(page.getByText(/^The coach said/)).toBeVisible(); await expect(page.getByText(/^You said/)).toHaveCount(0);
  await expect(page.getByText('Noticed last · Mon, 21 Dec', { exact: true })).toBeVisible(); await expect(page.getByText(/\byou\b/i)).toHaveCount(0);
});
test('a line kept while they were in another class stays with the child', async ({ page }) => {
  await openChild(page, SUBJECTS[0], 'Aarav', memory([{ ...klass(SESSIONS[0], { notes: [say('Loved the clay')] }), batch_id: uuid(77), class_name: 'Clay' }])); await expect(page.getByText('Loved the clay', { exact: true })).toBeVisible();
});
test('a moment opens where it is kept, and Back returns to Moments; the child opened afresh starts at Overview', async ({ page }) => {
  await openChild(page, SUBJECTS[0], 'Aarav', memory([klass(SESSIONS[3], { notes: [say('Joined in well')] })])); await button(page, /^Moments/).click(); await page.getByText('Joined in well', { exact: true }).click(); await expect(page.getByTestId('v6-crec')).toBeVisible();
  await button(page, 'Back').click(); await expect(button(page, /^Moments/)).toHaveAttribute('aria-pressed', 'true'); await button(page, 'Back').click(); await page.getByText('Aarav', { exact: true }).click(); await expect(button(page, 'Overview')).toHaveAttribute('aria-pressed', 'true');
  await button(page, /^Moments/).click(); await page.getByText('Joined in well', { exact: true }).click(); await expect(page.getByTestId('v6-crec')).toBeVisible(); await tab(page, 'Students'); await page.getByText('Aarav', { exact: true }).click(); await expect(button(page, 'Overview')).toHaveAttribute('aria-pressed', 'true');
});
test('Record a moment opens Record over this page', async ({ page }) => { await open(page); await button(page, 'Record a moment with Aarav').click(); await expect(page.getByTestId('v6-record-sheet')).toBeVisible(); });
test('the notes could not be read: the page says so, claims nothing about the child, and everything else on it works', async ({ page }) => {
  await open(page, SUBJECTS[0], { fail: ['class_memory'] }); await expect(page.getByTestId('v6-error')).toBeVisible(); await expect(page.getByText('No moments with Aarav yet', { exact: true })).toHaveCount(0); await expect(button(page, /^Correct the name/)).toBeVisible();
  await button(page, 'Next steps').click(); await expect(parentCard(page)).toBeVisible(); await page.evaluate(() => { (window as any).__broken.length = 0; }); await button(page, 'Try again').click(); await expect(page.getByText('Nothing waiting for Aarav', { exact: true })).toBeVisible();
});
test('a server without the tables of V6.6: nothing was noted, nothing is said about an agreement', async ({ page }) => {
  await open(page); await page.waitForTimeout(100); await expect(page.getByText('No moments with Aarav yet', { exact: true })).toBeVisible(); await button(page, 'Next steps').click(); await expect(page.getByText('Invite with consent. We never message without you.', { exact: true })).toBeVisible(); await expect(page.getByText(/agreed/i)).toHaveCount(0);
});
test('a picture shared with the parent is counted, and the parent’s answer is said', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: { ...seen(SUBJECTS[0]), moment_shares: [{ id: uuid(990), academy_id: 'academy-test', batch_id: BATCH, session_id: SESSIONS[3].id, coach_id: 'user-test', capture_id: null, student_id: A, media_id: null, observation_id: null, activity_name: null, caption: 'A fine circle', from_video: false, shared_at: '2026-12-21T12:00:00Z', withdrawn_at: null, file_deleted_at: null }], 'rpc class_media_agreements': [[{ student_id: A, photos: true, videos: false, ai_notes: false }]] } });
  await button(page, 'Next steps').click(); await expect(page.getByText('1 picture shared', { exact: true })).toBeVisible(); await expect(page.getByText('Agreed to photos, not to videos. We never message without you.', { exact: true })).toBeVisible();
});
test('Share feedback opens Feedback for this child (V6-ACT-49)', async ({ page }) => {
  await open(page); await button(page, 'Share feedback for Aarav').click(); await expect(page.getByTestId('v6-feedback')).toBeVisible();
  await expect(button(page, 'Aarav')).toHaveAttribute('aria-pressed', 'true');
});
/** Opens Feedback from Aarav's page, chooses Mira S there, and with `text` writes for her. */
const turned = async (page: Page, text?: string) => { await open(page); await button(page, 'Share feedback for Aarav').click(); await button(page, 'Mira S').click(); await expect(button(page, 'Mira S')).toHaveAttribute('aria-pressed', 'true'); await button(page, '⌨ Type').click(); if (text) await page.getByLabel('Write feedback', { exact: true }).fill(text); };
for (const text of [undefined, 'Mira mixed two greens']) test(`Share feedback for Aarav chooses Aarav again after another child was chosen there, ${text ? 'with words that wait for her' : 'nothing written'} (QA-DEF-15062)`, async ({ page }) => {
  await turned(page, text); await tab(page, 'Students'); await page.getByText('Aarav', { exact: true }).click(); await button(page, 'Share feedback for Aarav').click();
  await expect(button(page, 'Aarav')).toHaveAttribute('aria-pressed', 'true'); await expect(button(page, 'Mira S')).toHaveAttribute('aria-pressed', 'false');
  await button(page, '⌨ Type').click(); const box = page.getByLabel('Write feedback', { exact: true }); await expect(box).toHaveValue(''); await box.fill('Finished two pattern strips'); await button(page, 'Preview message').click();
  await expect(page.getByText('Private to Aarav’s parent. Parents must have consented to updates.', { exact: true })).toBeVisible(); await expect(page.getByText(/Mira/)).toHaveCount(0);
  if (text) { await tab(page, 'Students'); await page.getByText('Mira S', { exact: true }).click(); await button(page, 'Share feedback for Mira').click(); await expect(button(page, 'Mira S')).toHaveAttribute('aria-pressed', 'true'); await expect(box).toHaveValue(text); }
});
test('Edit after Preview keeps the child who was chosen in Feedback, not the one it was opened for (QA-DEF-15062)', async ({ page }) => {
  await turned(page, 'Mira mixed two greens'); await button(page, 'Preview message').click(); await expect(page.getByText('Private to Mira S’s parent. Parents must have consented to updates.', { exact: true })).toBeVisible(); await button(page, 'Edit').click();
  await expect(button(page, 'Mira S')).toHaveAttribute('aria-pressed', 'true'); await expect(page.getByLabel('Write feedback', { exact: true })).toHaveValue('Mira mixed two greens');
});
const asks = async (page: Page, name: string, say = name) => { await tab(page, 'Students'); await page.getByText(name, { exact: true }).click(); await button(page, `Share feedback for ${say}`).click(); await expect(button(page, name)).toHaveAttribute('aria-pressed', 'true'); };
const writing = (page: Page) => page.getByLabel('Write feedback', { exact: true }), types = async (page: Page) => { if (!await writing(page).isVisible()) await button(page, '⌨ Type').click(); };
test('words that wait for a child come back at a tap on the name and are never written over (QA-DEF-15062)', async ({ page }) => {
  await turned(page, 'one'); await asks(page, 'Aarav'); await types(page); await expect(writing(page)).toHaveValue(''); await button(page, 'Mira S').click(); await expect(writing(page)).toHaveValue('one'); await writing(page).fill('one two');
  await asks(page, 'Aarav'); await types(page); await expect(writing(page)).toHaveValue(''); await asks(page, 'Mira S', 'Mira'); await expect(writing(page)).toHaveValue('one two');
});
test('two children named Mira: each page opens its own child, on the form and on the preview, also after a reload (QA-DEF-15062)', async ({ page }) => {
  await open(page); await asks(page, 'Mira S', 'Mira'); await types(page); await writing(page).fill('Mixed two greens'); await asks(page, 'Mira K', 'Mira'); await expect(button(page, 'Mira S')).toHaveAttribute('aria-pressed', 'false'); await types(page); await expect(writing(page)).toHaveValue(''); await writing(page).fill('Cut a long strip');
  await page.reload(); await asks(page, 'Mira S', 'Mira'); await expect(writing(page)).toHaveValue('Mixed two greens'); await button(page, 'Preview message').click(); await expect(page.getByText(/^Private to Mira S’s parent/)).toBeVisible(); await expect(page.getByText('Cut a long strip')).toHaveCount(0);
  await asks(page, 'Mira K', 'Mira'); await expect(writing(page)).toHaveValue('Cut a long strip'); await button(page, 'Preview message').click(); await expect(page.getByText(/^Private to Mira K’s parent/)).toBeVisible();
});
test('Feedback opened from the bar, for no child: the words that stand there keep the name they were written for (QA-DEF-15062)', async ({ page }) => {
  await turned(page, 'Mira mixed two greens'); await asks(page, 'Aarav'); await tab(page, 'Home'); await tab(page, 'Feedback'); await button(page, 'To parents').click();
  await expect(button(page, 'Mira S')).toHaveAttribute('aria-pressed', 'true'); await expect(writing(page)).toHaveValue('Mira mixed two greens'); await button(page, 'Preview message').click(); await expect(page.getByText(/^Private to Mira S’s parent/)).toBeVisible();
});
test('a child without a class: put in one here, and only then feedback', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: { ...seen(SUBJECTS[0]), enrolments: [] } });
  await button(page, 'Share feedback for Aarav').click(); await expect(page.getByText('Add Aarav to a class first', { exact: true })).toBeVisible();
  await button(page, 'Add to a class').click(); await page.getByTestId('v6-sheet').getByText('Beginners', { exact: true }).click();
  await expect(button(page, 'Add to a class')).toHaveCount(0); expect((await sent(page, 'add_batch_students'))[0][1].student_ids).toEqual([KID(0)]);
});
const away = (...who: number[]) => ({ enrolment_pauses: who.map(i => ({ id: uuid(300 + i), enrolment_id: uuid(200 + i), paused_from: '2026-12-20', paused_until: null, cancelled_at: null })) });
test('the page of a paused child says why there is no feedback now', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: { ...seen(SUBJECTS[0]), ...away(0) } }); await button(page, 'Share feedback for Aarav').click();
  await expect(page.getByText('Aarav is paused. Resume first, under Pause, move or leave a class', { exact: true })).toBeVisible();
});
test('Feedback leaves a paused child out', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: { ...seen(SUBJECTS[0]), ...away(0) } }); await tab(page, 'Feedback'); await expect(button(page, 'Mira S')).toBeVisible(); await expect(button(page, 'Aarav')).toHaveCount(0);
});
test('a class where everyone is paused says so in Feedback', async ({ page }) => {
  await signIn(page, SUBJECTS[0], { data: { ...seen(SUBJECTS[0]), ...away(0, 1, 2, 3, 4, 5) } }); await tab(page, 'Feedback');
  await expect(page.getByText('Everyone in this class is paused', { exact: true })).toBeVisible(); await expect(page.getByText('No students yet', { exact: true })).toHaveCount(0);
});
test('an invitation needs the coach’s check, goes to one e-mail and says nothing about the child', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']); await open(page); await toParent(page); await parentCard(page).click();
  const make = button(page, 'Make the invitation'); await page.getByLabel('Parent’s email', { exact: true }).fill('parent@example.test'); await expect(make).toBeDisabled();
  await page.getByRole('checkbox').click(); await make.click(); await button(page, 'Copy the invitation').click(); await expect(page.getByText('Invitation copied', { exact: true })).toBeVisible();
  const ink = (text: RegExp) => page.getByText(text).evaluate(e => getComputedStyle(e).color); expect(await ink(/^Invitation copied$/)).toBe(await ink(/^Ready\. Share it only/)); // done, not a warning (QA-DEF-13399)
  expect((await sent(page, 'issue_parent_link_invite'))[0][1]).toMatchObject({ target_student: KID(0), guardian_email: 'parent@example.test' });
  expect(await page.evaluate(() => navigator.clipboard.readText())).not.toMatch(/Aarav|Beginners|circle|Focus/i);
});
test('a parent who asked is connected only after the coach checked', async ({ page }) => {
  const data = seen(SUBJECTS[0]); data.families = [{ student_id: KID(0), student_name: 'Aarav', status: 'requested', held_count: 0 }]; data.requests = [{ id: 'r1', student_id: KID(0), student_name: 'Aarav', parent_user_id: 'p', guardian_email: 'parent@example.test', parent_name: 'Fictional Priya', child_name: 'Aarav', born_on: null }, { id: 'r2', student_id: KID(1), student_name: 'Mira S', parent_user_id: 'q', guardian_email: 'other@example.test', parent_name: 'Fictional Other', child_name: 'Mira', born_on: null }];
  await open(page, SUBJECTS[0], { data }); await toParent(page); await expect(page.getByText('Waiting for your yes', { exact: true })).toBeVisible(); await parentCard(page).click();
  await expect(page.getByText('Fictional Other', { exact: false })).toHaveCount(0); const yes = button(page, 'Yes, connect them'); await expect(yes).toBeDisabled();
  await page.getByRole('checkbox', { name: 'I checked that this is Aarav’s parent.' }).click(); await yes.click();
  await expect.poll(() => sent(page, 'review_parent_connection_request')).toEqual([['review_parent_connection_request', { target_request: 'r1', approve: true }]]);
});
const connected = () => { const data = seen(SUBJECTS[0]); data.families = [{ student_id: KID(0), student_name: 'Aarav', status: 'connected', link_id: 'l1', held_count: 0 }, { student_id: KID(1), student_name: 'Mira S', status: 'connected', link_id: 'l2', held_count: 0 }]; data.family_thread_states = []; data.family_messages = [{ id: 'm1', link_id: 'l1', sender: 'parent', body: 'Will there be class on Friday?', created_at: '2026-12-21T03:00:00Z' }, { id: 'm2', link_id: 'l2', sender: 'parent', body: 'Another family’s words', created_at: '2026-12-22T03:00:00Z' }]; return data; };
test('a connected family’s conversation opens from the Parent card, this family’s only, and Back returns to the child', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: connected() }); await toParent(page); await expect(page.getByText('Connected', { exact: true })).toBeVisible(); await expect(page.getByText('Updates you approve reach them in Parent Plus. Tap for messages.', { exact: true })).toBeVisible(); await button(page, /Messages with Aarav’s family$/).click();
  await expect(page.getByText('Will there be class on Friday?', { exact: true })).toBeVisible(); await expect(page.getByText('Another family’s words', { exact: true })).toHaveCount(0);
  await page.getByLabel('Message', { exact: true }).fill('Yes, at 4 PM.'); await button(page, 'Send message').click(); await expect(page.getByText('Message saved.', { exact: true })).toBeVisible();
  expect((await sent(page, 'send_family_message')).map(x => x[1])).toEqual([{ target_link: 'l1', body_in: 'Yes, at 4 PM.' }]);
  await button(page, 'Back').click(); await expect(button(page, 'Share feedback for Aarav')).toBeVisible();
});
test('a private message: a word that may be a child’s name is asked first, then it goes (V6-R-27)', async ({ page }) => {
  await open(page, SUBJECTS[0], { data: { ...connected(), 'rpc v6_message_words_to_ask': [['Kabirbhai']] } }); await toParent(page); await button(page, /Messages with Aarav’s family$/).click(); await page.getByLabel('Message', { exact: true }).fill('He danced with Kabirbhai.'); await button(page, 'Send message').click();
  await expect(page.getByText('Is “Kabirbhai” another child’s name? This family must not read it.', { exact: true })).toBeVisible(); expect(await sent(page, 'send_family_message')).toEqual([]); await button(page, 'No, not another child').click(); await button(page, 'Send message').click(); await expect(page.getByText('Message saved.', { exact: true })).toBeVisible();
  expect((await sent(page)).map(x => x[0]).filter(n => /v6_ordinary|send_family/.test(n))).toEqual(['v6_ordinary_words', 'send_family_message']);
});
test('"Tap for messages" stands only where a tap opens them: not for the administrator (QA-DEF-13567)', async ({ page }) => {
  await open(page, SUBJECTS[0], { role: 'admin', data: connected() }); await toParent(page); await expect(page.getByText('Connected', { exact: true })).toBeVisible(); await expect(page.getByText('Updates you approve reach them in Parent Plus.', { exact: true })).toBeVisible(); await expect(page.getByText(/Tap for messages/)).toHaveCount(0); await expect(button(page, /Messages with Aarav’s family$/)).toHaveCount(0);
});
test('a coach who is not the owner is offered no conversation: the server gives it to the owner only', async ({ page }) => { await open(page, SUBJECTS[0], { role: 'coach', data: { ...connected(), families: null } }); await toParent(page); await expect(page.getByText('Ask your academy', { exact: true })).toBeVisible(); await expect(button(page, /Messages with Aarav’s family$/)).toHaveCount(0); });
for (const [size, width] of SIZES) test(`${size} text at ${width}: nothing is cut or overlaps`, async ({ page }) => {
  await page.setViewportSize({ width, height: 812 }); await open(page, SUBJECTS[2], { size }); expect(await cutOff(page, 'student', width)).toEqual([]);
});
test('a child’s name can be corrected: only the name is sent, and the screen shows it', async ({ page }) => {
  await open(page); await button(page, /^Correct the name/).click(); const box = page.getByLabel('Name', { exact: true }); await expect(box).toHaveValue('Aarav'); await expect(button(page, 'Save the name')).toBeDisabled();
  await box.fill('  Aarav   K '); await button(page, 'Save the name').click(); await expect(page.getByText('Name saved', { exact: true })).toBeVisible(); await expect(page.getByText('Aarav K', { exact: true }).first()).toBeVisible();
  expect((await sent(page, 'v6_rename_student')).map(x => x[1])).toEqual([{ target_student: KID(0), was: 'Aarav', new_name: 'Aarav K' }]);
});
test('a name that could not be saved stays in the box, and the screen says so', async ({ page }) => {
  await open(page, SUBJECTS[0], { fail: ['v6_rename_student'] }); await button(page, /^Correct the name/).click(); await page.getByLabel('Name', { exact: true }).fill('Aarav K'); await button(page, 'Save the name').click();
  await expect(page.getByText('That could not be saved. Try again.', { exact: true })).toBeVisible(); await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Aarav K');
});
for (const [role, may] of [['coach', 1], ['admin', 0]] as const) test(`${role}: ${may ? 'may' : 'may not'} correct the name`, async ({ page }) => { await open(page, SUBJECTS[0], { role, data: people(SUBJECTS[0], { families: null }) }); await expect(button(page, /^Correct the name/)).toHaveCount(may); });
test('a class that could not be saved says so in the sheet, where the coach is looking (QA-DEF-13393)', async ({ page }) => {
  const data = seen(SUBJECTS[0]); data.enrolments = []; await open(page, SUBJECTS[0], { data, fail: ['add_batch_students'] }); await button(page, 'Add to a class').click();
  const sheet = page.getByTestId('v6-sheet'); await sheet.getByRole('button', { name: /^Beginners/ }).click(); await expect(sheet.getByText('That could not be saved. Try again.', { exact: true })).toBeVisible();
});
test('before the database can save a name, the coach reads that it is not possible yet, not "try again"', async ({ page }) => {
  await open(page); await page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = async (i: any, o: any) => String(i.url ?? i).includes('v6_rename_student') ? new Response(JSON.stringify({ code: 'PGRST202', message: 'no function' }), { status: 404, headers: { 'Content-Type': 'application/json' } }) : inner(i, o); });
  await button(page, /^Correct the name/).click(); await page.getByLabel('Name', { exact: true }).fill('Aarav K'); await button(page, 'Save the name').click();
  await expect(page.getByText('Names cannot be changed here yet. Nothing was changed.', { exact: true })).toBeVisible(); await expect(page.getByText('Name saved', { exact: true })).toHaveCount(0);
});
test('how the owner wrote a name stands: an invited coach reads it and cannot change it, their own answer they can (QA-DEF-13764)', async ({ page }) => {
  const id = KID(0), data = { ...connected(), families: null, 'rpc v6_child_spellings': [{ scripts: ['devanagari', 'gujarati'], said: [{ student: id, script: 'devanagari', written: 'आरव', kept: true }, { student: id, script: 'gujarati', written: 'આરવ' }] }] } as any;
  await open(page, SUBJECTS[0], { role: 'coach', data }); await expect(page.getByText('In your language: आरव. Only the owner of the academy can change it.', { exact: true })).toBeVisible(); await expect(page.getByRole('button', { name: /आरव/ })).toHaveCount(0); await expect(page.getByRole('button', { name: /આરવ/ })).toBeVisible();
  // Written by the owner while this screen was open: refused, and the reason is the true one.
  await page.evaluate(() => { const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => (String(i?.url ?? i).endsWith('/rpc/v6_save_child_spelling') ? new Response(JSON.stringify({ code: 'P0409', message: 'This name has an answer already' }), { status: 400, headers: { 'Content-Type': 'application/json' } }) : inner(i, o)); });
  await page.getByRole('button', { name: /આરવ/ }).click(); await button(page, 'Take it away').click(); await expect(page.getByText('This name is written already. Ask the owner of the academy to change it.', { exact: true })).toBeVisible();
});
test('a private message: whose names could not be checked is said, not the child’s own; a refusal shows the word (QA-DEF-13758, 13765)', async ({ page }) => {
  const spelt = (written: string | null) => [{ scripts: ['devanagari'], said: written ? [{ student: '00000000-0000-4000-8000-000000000103', script: 'devanagari', written }] : [] }]; await open(page, SUBJECTS[0], { data: { ...connected(), 'rpc v6_child_spellings': spelt(null) } }); await toParent(page); await button(page, /Messages with Aarav’s family$/).click(); const box = page.getByLabel('Message', { exact: true });
  await box.fill('He sang well'); await expect(page.getByText(/^We could not check/)).toHaveCount(0); await box.fill('कब्बू ने आज अच्छा गाया'); const line = page.getByText(/^We could not check these names in your language: /); await expect(line).toBeVisible(); await expect(line).not.toContainText('Aarav');
  await page.evaluate(s => { const w = window as any; w.__data['rpc v6_child_spellings'] = s; const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => (String(i?.url ?? i).endsWith('/rpc/send_family_message') ? new Response(JSON.stringify({ code: '22023', message: 'This message names another child. Take that name out.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }) : inner(i, o)); }, spelt('कब्बू'));
  await button(page, 'Send message').click(); await expect(page.getByText(/^About “कब्बू”: /)).toBeVisible();
});
test('a private message only the server refuses, for a last name two children share: the word is shown (QA-DEF-14910)', async ({ page }) => {
  const mine = connected() as any, students = mine.students.map((s: any, i: number) => ({ ...s, name: i === 0 ? 'Kiran Patel' : i === 1 ? 'Riya Patel' : s.name }));
  await signIn(page, SUBJECTS[0], { data: { ...mine, students, 'rpc v6_child_spellings': [{ scripts: ['devanagari'], said: [{ student: students[1].id, script: 'devanagari', written: 'रिया पटेल' }] }] } }); await tab(page, 'Students'); await page.getByText('Kiran Patel', { exact: true }).click(); await toParent(page); await page.getByRole('button', { name: /Messages with / }).click();
  await page.evaluate(() => { const inner = window.fetch.bind(window); window.fetch = async (i: any, o?: any) => (String(i?.url ?? i).endsWith('/rpc/send_family_message') ? new Response(JSON.stringify({ code: '22023', message: 'This message names another child. Take that name out.' }), { status: 400, headers: { 'Content-Type': 'application/json' } }) : inner(i, o)); });
  await page.getByLabel('Message', { exact: true }).fill('किरण पटेल ने अच्छा गाया'); await button(page, 'Send message').click(); await expect(page.getByText(/^About “पटेल”: /)).toBeVisible();
});
test('families that could not be read: the owner is not told that no parent is connected', async ({ page }) => {
  await open(page, SUBJECTS[0], { fail: ['get_coach_families'] }); await toParent(page); await expect(page.getByText('We could not read whether a parent is connected.', { exact: true })).toBeVisible(); await expect(page.getByText('Not connected yet', { exact: true })).toHaveCount(0); await expect(parentCard(page)).toBeVisible();
});
test('an invited coach: a child who left their list is not named on another child’s page', async ({ page }) => {
  await openChild(page, SUBJECTS[0], 'Aarav', { role: 'coach', data: people(SUBJECTS[0], { families: null, 'rpc class_memory': [[klass(SESSIONS[0], { notes: [say('Shared with Vikram'), say('Built a tower', { student: uuid(950), student_name: 'Vikram' })] })]] }) });
  await expect(page.getByText('Shared with a classmate', { exact: true })).toBeVisible(); await expect(page.getByText(/Vikram/)).toHaveCount(0);
});
test('a recording without a line stands under Moments as "Kept without a note", names no other child, and opens', async ({ page }) => {
  await openChild(page, SUBJECTS[0], 'Aarav', memory([], { 'rpc my_captures': [[{ id: uuid(960), revision: 1, session_id: null, batch_id: null, class_name: null, starts_at: null, students: [{ id: KID(0), name: 'Aarav' }], mode: 'text', purpose: 'student', title: 'Drew with Kabir', words: 'x', points: [], seconds: null, activity_key: null, activity_name: null, has_sound: false, from_file: false, share: null, created_at: '2026-12-21T12:00:00Z' }]] })); await button(page, 'Moments').click(); await expect(page.getByText('Kept without a note', { exact: true })).toBeVisible();
  await expect(page.getByText('Drew with a classmate', { exact: true })).toBeVisible(); await expect(page.getByText(/Kabir/)).toHaveCount(0); await page.getByText('Drew with a classmate', { exact: true }).click(); await expect(page.getByTestId('v6-rec1')).toBeVisible();
});
