// S-05 browser leg (CP-F10): four spoken answers become a draft Teaching Path in the coach's words; parents see nothing until approval.
// Prototype v4 views `talk` and `path`; spec testing/v4/scenarios/S-05-spoken-answers-draft-path.md. Fictional data; fixture backend.
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedTest } from './blocked';

const Q = ['What do you do with a new child in the first month?', 'What tells you a child is ready for the next thing?', 'What do your children usually enjoy or find hard?', 'What might a parent notice after three months of regular classes?'];
const A = ['Pehle mahine mein bachche ko mitti se dosti karne dete hain.', 'Jab bachcha khud bole “main yeh banaunga”.', 'They love painting. Joining two pieces is hard for them.', 'They sit with the clay longer and make something they can name.'];

async function openBatch(page: Page) {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await page.getByRole('tab', { name: 'Students', exact: true }).click();
  await page.getByRole('button', { name: 'Batches', exact: true }).click();
  await page.getByRole('button', { name: 'Open batch Fictional Clay Class', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Teaching path', exact: true })).toBeVisible();
}
/** v4 talk flow: one question at a time (the answer box is labelled with the question text). */
async function answerAll(page: Page) {
  for (let i = 0; i < 4; i++) {
    await page.getByLabel(Q[i], { exact: true }).fill(A[i]);
    if (i < 3) await page.getByRole('button', { name: 'Next question', exact: true }).click();
  }
}
const published = (page: Page) => page.evaluate(() => ((window as unknown as { __pathFixture?: { published: unknown[] } }).__pathFixture?.published ?? []).length);

test('S-05 B1 a drafted path is not shared with parents until approved, and the screen says so', async ({ page }) => {
  await openBatch(page);
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await answerAll(page);
  await page.getByRole('button', { name: 'Draft my path', exact: true }).click();
  await expect(page.getByLabel('Stage 1 name', { exact: true })).toBeVisible();
  await expect(page.getByText('Edit anything; nothing is official until you approve.')).toBeVisible();
  expect(await published(page)).toBe(0);
  // leaving the editor keeps the draft private and the card says parents do not see it
  await page.getByRole('button', { name: 'Back', exact: true }).click();
  await expect(page.getByText('Draft (not approved)', { exact: true })).toBeVisible();
  await expect(page.getByText('Only you can see this for now. Parents do not see it yet.')).toBeVisible();
  expect(await published(page)).toBe(0);
  await page.getByRole('button', { name: 'Continue editing draft', exact: true }).click();
  await page.getByRole('button', { name: 'Approve path', exact: true }).click();
  await expect(page.getByText('Path approved and shared with parents of this batch.')).toBeVisible();
  expect(await published(page)).toBe(1);
  await expect(page.getByText('Approved version 1', { exact: true })).toBeVisible();
  await expect(page.getByText('Draft (not approved)', { exact: true })).toHaveCount(0);
});

test('S-05 B2 blank description is refused and no draft appears (boundary: zero answers)', async ({ page }) => {
  await openBatch(page);
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await page.getByRole('button', { name: 'Draft my path', exact: true }).click();
  await expect(page.getByText('Describe how you teach, in a few sentences.', { exact: true }).last()).toBeVisible();
  await expect(page.getByLabel('Stage 1 name', { exact: true })).toHaveCount(0);
  expect(await published(page)).toBe(0);
});

test('S-05 B2b whitespace-only description is refused like a blank one', async ({ page }) => {
  await openBatch(page);
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await page.getByLabel(Q[0], { exact: true }).fill('   \n  ');
  await page.getByRole('button', { name: 'Draft my path', exact: true }).click();
  await expect(page.getByText('Describe how you teach, in a few sentences.', { exact: true }).last()).toBeVisible();
  await expect(page.getByLabel('Stage 1 name', { exact: true })).toHaveCount(0);
  expect(await published(page)).toBe(0);
});

test('S-05 B3 talk screen asks the four questions one at a time', async ({ page }) => {
  await openBatch(page);
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Tell us how you teach', exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(Q[0], { exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Speak in English, Hindi or a mix. You can also type.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('question 1 of 4')).toBeVisible({ timeout: 3000 });
  for (const later of Q.slice(1)) await expect(page.getByText(later, { exact: true })).toHaveCount(0);
});

blockedTest('P44', 'S-05 B4 four answers make a draft whose signs carry the coach words, hidden from parents', 'V7', async ({ page }) => {
  await openBatch(page);
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await expect(page.getByLabel('Your words (check and correct)', { exact: true })).toBeVisible({ timeout: 3000 }); // prototype field label
  for (let i = 0; i < 4; i++) {
    await expect(page.getByText(Q[i], { exact: true })).toBeVisible({ timeout: 3000 });
    await page.getByLabel('Your words (check and correct)', { exact: true }).fill(A[i]);
    await page.getByRole('button', { name: 'Next question', exact: true }).click();
  }
  await expect(page.getByText('4 of 4 answered')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('The draft uses your words. Nothing is official until you approve it.')).toBeVisible({ timeout: 3000 });
  expect(await published(page)).toBe(0);
  await page.getByRole('button', { name: 'Create my draft path (simulated AI)', exact: true }).click();
  // the coach's own line must sit under the signs of a stage, not merely be echoed back
  await expect.poll(async () => {
    const boxes = page.getByLabel(/^Stage \d+ signs$/);
    const values: string[] = [];
    for (let i = 0; i < await boxes.count(); i++) values.push(await boxes.nth(i).inputValue());
    return values.join('\n');
  }, { timeout: 3000 }).toContain('Jab bachcha khud bole “main yeh banaunga”.');
  await expect(page.getByText('Draft. Parents cannot see it. Edit anything that does not sound like you.')).toBeVisible({ timeout: 3000 });
  expect(await published(page)).toBe(0);
});

blockedTest('P44', 'S-05 B5 skipping every question is refused with the prototype message', 'V7', async ({ page }) => {
  await openBatch(page);
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  for (let i = 0; i < 4; i++) {
    await expect(page.getByRole('button', { name: 'Skip', exact: true })).toBeVisible({ timeout: 3000 });
    await page.getByRole('button', { name: 'Skip', exact: true }).click();
  }
  await expect(page.getByRole('button', { name: 'Create my draft path (simulated AI)', exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('0 of 4 answered')).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Create my draft path (simulated AI)', exact: true }).click();
  await expect(page.getByText('Answer at least one question, or start from a sample.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByLabel(/^Stage \d+ signs$/)).toHaveCount(0);
  expect(await published(page)).toBe(0);
});

blockedTest('P44', 'S-05 B6 next question with a blank answer is refused and stays on the same question', 'V7', async ({ page }) => {
  await openBatch(page);
  await page.getByRole('button', { name: 'Describe how you teach', exact: true }).click();
  await expect(page.getByText(Q[0], { exact: true })).toBeVisible({ timeout: 3000 });
  await page.getByRole('button', { name: 'Next question', exact: true }).click();
  await expect(page.getByText('Record or type an answer, or tap Skip.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(Q[0], { exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(Q[1], { exact: true })).toHaveCount(0);
});
