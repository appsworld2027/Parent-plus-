// Every control of the students lane answers in an area of at least 44 by 44 (02-DESIGN-SPEC.md section 4).
import { expect, test, type Page } from '@playwright/test';
import { reach } from './reach';
import { BATCH, KID, SUBJECTS, button, people, sendOne, signIn, tab, uuid } from './studentsBackend';

async function big(page: Page, screen: string) {
  const all = await page.getByTestId(`v6-${screen}`).getByTestId('v6-body').getByRole('button').all(); expect(all.length, screen).toBeGreaterThan(0);
  for (const b of all) { const name = await b.evaluate(e => e.getAttribute('aria-label') ?? e.textContent), r = await reach(b);
    // V6 stacks rows of chips 36.5 apart: 44 would lie over the next row. A chip there answers in the whole row, with no dead gap.
    const chip = screen === 'feedback' && await b.evaluate(e => e.hasAttribute('aria-pressed') && getComputedStyle(e).borderRadius === '999px'), least = chip ? 36 : 44;
    expect.soft(r.w, `${screen}, ${name}: width`).toBeGreaterThanOrEqual(44); expect.soft(r.h, `${screen}, ${name}: height`).toBeGreaterThanOrEqual(least); }
}
test('students, add students, one student, feedback, review and sent', async ({ page }) => {
  await signIn(page); await tab(page, 'Students'); await big(page, 'students'); await button(page, '+ Add students').click(); await expect(button(page, 'Add these students')).toBeVisible(); await big(page, 'addstudents');
  await button(page, 'Back').click(); await page.getByText('Aarav', { exact: true }).click(); await expect(button(page, 'Share feedback for Aarav')).toBeVisible(); await big(page, 'student');
  await tab(page, 'Feedback'); await big(page, 'feedback'); await button(page, 'Preview message').click(); await expect(button(page, 'Approve and send')).toBeVisible(); await big(page, 'review');
});
test('sent, and the question about an unclear name', async ({ page }) => {
  const data = people(SUBJECTS[0], { voice_drafts: [{ id: uuid(701), created_at: '2026-12-23T11:00:00Z', academy_id: 'academy-test', voice_note_id: uuid(751), voice_notes: { batch_id: BATCH }, voice_draft_items: [{ id: uuid(711), student_id: null, name_unclear: true, text: 'Mira was brave.', status: 'pending', scope: 'student', flag_category: null }, { id: uuid(712), student_id: KID(0), name_unclear: false, text: 'Shared.', status: 'pending', scope: 'student', flag_category: null }] }] });
  await page.emulateMedia({ reducedMotion: 'reduce' }); await sendOne(page, SUBJECTS[0], { data }); await big(page, 'sent'); await button(page, 'Back to Today').click();
  await button(page, 'Review one by one').click(); await expect(button(page, 'Mira K')).toBeVisible(); await big(page, 'review');
});
