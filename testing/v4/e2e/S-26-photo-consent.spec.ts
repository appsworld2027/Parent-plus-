// S-26 A photo of a child without recorded consent cannot be published; the coach is told why; text-only feedback for the same child is unaffected. Browser leg.
// Oracle: 05-scenarios.md S-26; prototype postError "Media blocked. No recorded ... consent for <name>." Fixture: Fictional Ria has NO consent record (consent = no).
// Reaches the real Share to Parent screen through the shared fictional backends (classMediaBackend); the saved class photo is seeded straight into the fixture.
import { expect, test, type Page } from '@playwright/test';
import { login } from '../../../e2e/support/backend';
import { classMediaBackend } from '../../../e2e/support/classMediaBackend';
import { blockedTest } from './blocked';

async function toShareWithUnconsentedPhoto(page: Page) {
  await classMediaBackend(page); await login(page);
  await page.getByRole('tab', { name: 'Post', exact: true }).click();
  await page.getByRole('combobox', { name: 'Feedback batch', exact: true }).selectOption(await page.evaluate(() => (window as any).__coachFixture.roster.batches[0].id));
  const ids = await page.evaluate(() => ({ student: (window as any).__coachFixture.roster.students[0].id, session: (window as any).__coachFixture.classes[0].id }));
  await page.evaluate(({ student, session }) => { const m = (window as any).__mediaFixture; m.consents = []; m.media = [{ id: '00000000-0000-0000-0000-0000000000f1', session_id: session, subject_ids: [student], kind: 'photo', object_path: 'fictional/photo.jpg', content_type: 'image/jpeg', byte_size: 2048, state: 'ready', created_at: '2026-12-05T04:00:00Z' }]; }, ids);
  await page.getByRole('combobox', { name: 'Linked class (optional)', exact: true }).selectOption(ids.session);
  await page.getByRole('button', { name: 'One child', exact: true }).click();
  await page.getByRole('button', { name: await page.evaluate(() => (window as any).__coachFixture.roster.students[0].name), exact: true }).click();
  await page.getByLabel('Observation text', { exact: true }).fill('Fictional Ria shaped a bowl independently. Practise a smooth rim.');
  await page.getByRole('button', { name: 'Save feedback', exact: true }).click();
  await page.getByRole('button', { name: 'Review and share to Parent', exact: true }).click();
  await expect(page.getByRole('checkbox', { name: 'Parent handoff for Fictional Ria', exact: true })).toBeChecked();
}

test('S-26 B1 the photo of a child with no consent cannot be ticked, the screen says everyone pictured needs sharing permission, and the text-only note for her still shares with no photo', async ({ page }) => {
  await toShareWithUnconsentedPhoto(page);
  await expect(page.getByRole('checkbox', { name: 'Include class photo 1', exact: true })).toBeDisabled();
  await expect(page.getByText('Everyone pictured needs current sharing permission', { exact: false })).toBeVisible();
  await page.getByRole('checkbox', { name: 'I reviewed the feedback, recipients and media for parents', exact: true }).check();
  await page.getByRole('button', { name: 'Share approved feedback to Parent', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Reviewed and saved — awaiting parent connection', exact: true })).toBeVisible();
  const h = await page.evaluate(() => (window as any).__mediaFixture.handoffs);
  expect(h).toHaveLength(1); expect(h[0].media_ids).toEqual([]);
});

blockedTest('P38', 'S-26 B2 the block says whose consent is missing: "Media blocked. No recorded ... consent for Fictional Ria."', 'V2', async ({ page }) => {
  await toShareWithUnconsentedPhoto(page);
  await expect(page.getByText(/Media blocked\. No recorded [a-z-]+ consent for Fictional Ria\./)).toBeVisible({ timeout: 3000 });
});
