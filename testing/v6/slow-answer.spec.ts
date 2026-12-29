// QA-DEF-15058: one answer that takes long (the lessons of the classes) kept the whole Home grey. Fictional data.
import { expect, test } from '@playwright/test';
import { openToday, SUBJECTS } from './w6-support';

const paths = [{ batch_id: 'b1', created_at: '2026-12-20T03:30:00Z', version: 1, stages: ['One', 'Two', 'Three', 'Four'].map(name => ({ name, acts: [] })) }];
test('Home opens without the answer about the lessons, asks for no course meanwhile, and fills it in by itself', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { rpcs: { class_lessons: 'never' }, tables: { batch_teaching_paths: paths } }); // it waits until Home is drawn
  const home = page.getByTestId('v6-today'); await expect(home.getByText('Next class', { exact: true })).toBeVisible(); await expect(home.getByText(/students/).first()).toBeVisible();
  await expect(home.getByText(/^Theme:/)).toHaveCount(0); await expect(home.getByText(/choose.*course/i)).toHaveCount(0); await expect(home.getByText(/course confirmed/)).toHaveCount(0); // neither missing nor set
  await page.evaluate(() => (window as any).__late([])); await expect(home.getByText(/^Theme:/)).toBeVisible(); await expect(home.getByText(/course confirmed/)).toBeVisible();
});
