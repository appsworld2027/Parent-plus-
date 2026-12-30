// Someone who is not the academy's owner is offered only what the database lets them do (P279's list, P280 finding 6). Adding a child, putting one in a class and every step of a voice note are the owner's
// alone (save_student_profile, add_batch_students, create_voice_note, assign_voice_draft_item, finish_voice_draft, discard_voice_note); writing feedback for the owner to send is for all.
import { expect, test } from '@playwright/test';
import { BATCH, KID, SUBJECTS, button, people, sent, signIn, tab, uuid } from './studentsBackend';

const who = SUBJECTS[0], OWNER_ONLY = /^(save_student_profile|add_batch_students|create_voice_note|assign_voice_draft_item|finish_voice_draft|discard_voice_note|queue_parent_feedback)$/;
for (const role of ['admin', 'coach'] as const) {
  const data = (more = {}) => people(who, { families: null, ...more });
  test(`${role}: no way to add students, and who does is said`, async ({ page }) => {
    await signIn(page, who, { role, data: data() }); await tab(page, 'Students'); await expect(page.getByText(who.kids[0], { exact: true }).first()).toBeVisible(); await expect(button(page, /Add students/)).toHaveCount(0);
  });
  test(`${role}: with no students yet, the screens say who adds them`, async ({ page }) => {
    await signIn(page, who, { role, data: data({ students: [], enrolments: [] }) }); await tab(page, 'Students'); await expect(page.getByText('The academy’s owner adds the students', { exact: true })).toBeVisible(); await expect(button(page, /Add students/)).toHaveCount(0);
    // An administrator teaches no class, so Feedback begins with none and says where to write (05-DECISIONS, 29 Dec 2026, P435).
    await tab(page, 'Feedback'); await expect(page.getByText(role === 'admin' ? 'No class of your own yet' : 'The academy’s owner adds the students', { exact: true })).toBeVisible(); await expect(button(page, /Add students/)).toHaveCount(0);
  });
  test(`${role}: with no class yet, no class to add either`, async ({ page }) => {
    await signIn(page, who, { role, data: data({ batches: [], enrolments: [], class_sessions: [] }) }); await tab(page, 'Feedback'); await expect(page.getByText('Start with a class', { exact: true })).toBeVisible(); await expect(button(page, 'Add a Batch')).toHaveCount(0);
  });
  test(`${role}: a child in no class is not offered a class`, async ({ page }) => {
    await signIn(page, who, { role, data: data({ enrolments: [] }) }); await tab(page, 'Students'); await page.getByRole('button', { name: new RegExp(`^${who.kids[0]}`) }).first().click(); await expect(page.getByTestId('v6-student')).toBeVisible(); await expect(button(page, 'Add to a class')).toHaveCount(0);
  });
  test(`${role}: feedback is saved for the owner`, async ({ page }) => {
    await signIn(page, who, { role, data: data({ marker: [1] }) }); await tab(page, 'Feedback');
    if (role === 'admin') { // no class by itself: the way the page names, through the child, works
      await expect(page.getByText('No class of your own yet', { exact: true })).toBeVisible(); await expect(button(page, '⚡ Quick')).toHaveCount(0); await button(page, 'Open Students').click();
      await page.getByRole('button', { name: new RegExp(`^${who.kids[0]}`) }).first().click(); await expect(page.getByTestId('v6-student')).toBeVisible(); await page.locator('main').getByRole('button', { name: /^(?!Feedback$).*feedback/i }).first().click();
    }
    await expect(button(page, '⚡ Quick')).toBeVisible(); await expect(button(page, '🎙 Voice')).toBeVisible(); /* V6 draws it for every coach (QA-DEF-14206) */
    await button(page, '⌨ Type').click(); await page.getByLabel('Write feedback', { exact: true }).fill('We mixed two colours.'); await button(page, 'Preview message').click(); await button(page, 'Approve and save for the owner').click();
    await expect.poll(async () => (await sent(page, 'save_observation')).length).toBe(1); expect((await sent(page)).filter(x => OWNER_ONLY.test(x[0]))).toEqual([]);
  });
  test(`${role}: a voice note waiting for the owner is not theirs to send or close`, async ({ page }) => {
    const draft = { id: uuid(701), created_at: '2026-12-23T11:50:00Z', academy_id: 'academy-test', voice_note_id: uuid(901), voice_notes: { batch_id: BATCH }, voice_draft_items: [{ id: uuid(711), student_id: KID(1), name_unclear: false, text: 'Shared the paints.', status: 'pending', scope: 'student', flag_category: null }] };
    await signIn(page, who, { role, data: data({ voice_drafts: [draft], class_sessions: [] }) }); const open = button(page, 'Review one by one'); if (!await open.count()) return; // Today does not offer it: nothing to refuse
    await open.click(); await expect(page.getByTestId('v6-review')).toBeVisible(); await expect(page.getByTestId('v6-loading')).toHaveCount(0); await expect(button(page, 'Approve and send')).toHaveCount(0); await expect(button(page, 'Close')).toHaveCount(0);
  });
}
test('the owner still has all of it', async ({ page }) => {
  await signIn(page, who); await tab(page, 'Students'); await expect(button(page, /Add students/)).toBeVisible(); await tab(page, 'Feedback'); await expect(button(page, '🎙 Voice')).toBeVisible();
});
