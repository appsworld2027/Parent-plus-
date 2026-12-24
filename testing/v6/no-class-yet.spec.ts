// QA-DEF-13486: a coach who joined by "Invite a coach" has no class. Every tab opens, says so, and keeps its menu. Fictional data only.
import { expect, test } from '@playwright/test';
import { BATCHES, button, openToday, SUBJECTS } from './w6-support';

const refused = { fail: 403, code: '42501', message: 'Academy unavailable' };
test('a coach with no class yet can open every tab', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { role: 'coach', tables: { batches: [], class_sessions: [], students: [], enrolments: [], academy_staff: [{ id: 'g1' }] }, rpcs: { staff_role: 'coach', staff_batch_list: refused } });
  for (const tab of ['Today', 'Classes', 'Students', 'Feedback']) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: tab, exact: true }).click();
    await page.waitForTimeout(700);
    if (tab !== 'Students') await expect(page.getByText('No class is assigned to you yet. Your academy can add one.', { exact: true })).toBeVisible();
    await expect(page.getByText('Tell us when you teach', { exact: false })).toHaveCount(0); await expect(page.getByText('set up your week', { exact: false })).toHaveCount(0);
    await expect(page.getByText('Something went wrong', { exact: false })).toHaveCount(0);
    await expect(button(page, 'Menu')).toBeVisible();
  }
});

// QA-DEF-13490: an invited coach's classes have no course yet. Today does not offer to pick one, and the course screen says who does.
test('an invited coach is not sent to pick a course they cannot confirm', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { role: 'coach', tables: { batch_teaching_paths: [] }, rpcs: { staff_role: 'coach', staff_batch_list: BATCHES } });
  await expect(page.getByText('Next class', { exact: true })).toBeVisible();
  await expect(page.getByText('Pick a course for these classes', { exact: true })).toHaveCount(0);
  await page.getByText('Explore →', { exact: true }).click();
  await expect(page.getByText('Your academy’s owner confirms the course.', { exact: true })).toBeVisible();
  await expect(button(page, 'Use this course')).toHaveCount(0);
});

// Review P267 on #804: an Admin is never "assigned" a class, so the sentence for them names who adds classes.
test('an admin of an academy with no class is told the owner adds them', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { role: 'admin', tables: { batches: [], class_sessions: [], students: [], enrolments: [] }, rpcs: { staff_role: 'admin' } });
  for (const tab of ['Today', 'Classes', 'Feedback']) {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('button', { name: tab, exact: true }).click();
    await expect(page.getByText('The academy’s owner adds the classes.', { exact: true })).toBeVisible();
    await expect(page.getByText('assigned to you', { exact: false })).toHaveCount(0);
  }
});
