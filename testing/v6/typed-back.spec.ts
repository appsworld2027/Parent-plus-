// QA-DEF-13505 and 13504, found by the second retest (P280): typed words are never lost on Back without the question, and a slow line does not skip setup step 3. Fictional data.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import * as C from './classesFixture';
import * as I from './identityFixture';
import { KIDS, SUBJECTS, button, openMenu, openToday } from './w6-support';
import * as S from './studentsBackend';

const back = (page: Page) => page.evaluate(() => { setTimeout(() => history.back()); });
const ask = (page: Page) => page.getByText('Leave without saving?', { exact: true });
const box = (page: Page, label: string) => page.getByLabel(label, { exact: true });
/** Back with typed words: asked, kept; asked again, and only "Leave" loses them. */
async function asks(page: Page, label: string, words: string) {
  await back(page); await expect(ask(page)).toBeVisible(); await button(page, 'Keep editing').click(); await expect(ask(page)).toHaveCount(0); await expect(box(page, label)).toHaveValue(words);
  await back(page); await expect(ask(page)).toBeVisible(); await back(page); await expect(ask(page)).toHaveCount(0); await expect(box(page, label)).toHaveValue(words); // Back on the question is "no"
  await back(page); await button(page, 'Leave').click(); await expect(box(page, label)).toHaveCount(0);
}
async function support(page: Page, size?: 'S' | 'M' | 'L') {
  await openToday(page, SUBJECTS[0], { size, tables: { support_cases: [], account_requests: [], student_contacts: [] }, rpcs: { open_support_case: 'c9' } });
  await openMenu(page); await button(page, /Settings/).click(); await button(page, 'Support: message us').click(); await expect(button(page, 'Open a case')).toBeVisible();
}
test('Support: a typed case is asked about', async ({ page }) => { await support(page); await box(page, 'Case summary').fill('Fictional gate left open'); await asks(page, 'Case summary', 'Fictional gate left open'); });
test('Support: a typed problem is asked about', async ({ page }) => {
  await support(page); await box(page, 'Problem description').fill('The list would not open.'); await asks(page, 'Problem description', 'The list would not open.');
});
test('the question over a page has the one text size of V6.5, whatever size was chosen before (V6-R-72)', async ({ page }) => {
  const sizes: number[] = [];
  for (const size of ['S', 'L'] as const) { const own = await page.context().newPage(); await support(own, size); await box(own, 'Case summary').fill('Fictional'); await back(own); await expect(ask(own)).toBeVisible(); sizes.push(await ask(own).evaluate(e => parseFloat(getComputedStyle(e).fontSize))); await own.close(); }
  expect(sizes[1]).toBe(sizes[0]);
});
test('Support: with nothing typed Back asks nothing', async ({ page }) => { await support(page); await back(page); await expect(box(page, 'Case summary')).toHaveCount(0); await expect(ask(page)).toHaveCount(0); });
test('Correct what parents read: typed ages are asked about, kept when the row is closed and opened, and after saving nothing is asked', async ({ page }) => {
  await I.open(page, I.SUBJECTS[0], { live: true }); await I.go(page, 'page'); const row = page.getByRole('button', { name: /^Correct what parents read/ }); await row.click();
  await box(page, 'Ages').fill('6 – 9 years'); await row.click(); await expect(box(page, 'Ages')).toHaveCount(0); await row.click(); await expect(box(page, 'Ages')).toHaveValue('6 – 9 years');
  await back(page); await expect(ask(page)).toBeVisible(); await button(page, 'Keep editing').click(); await expect(box(page, 'Ages')).toHaveValue('6 – 9 years');
  await button(page, 'Save').click(); await expect(page.getByTestId('v6-toast').getByText('Saved', { exact: true })).toBeVisible(); await expect(box(page, 'Ages')).toHaveValue('6 – 9 years');
  await back(page); await expect(box(page, 'Ages')).toHaveCount(0); await expect(ask(page)).toHaveCount(0);
});
async function toClass(page: Page) { await C.open(page); await C.toClasses(page); await C.press(page, /, Beginners,/); }
test('Send broadcast message: typed words are asked about, also on a tap beside the sheet; Not now is an answer', async ({ page }) => {
  await toClass(page); await C.press(page, /^Send broadcast message/); await box(page, 'Your message').fill('Bring an apron.'); await asks(page, 'Your message', 'Bring an apron.');
  await C.press(page, /^Send broadcast message/); await box(page, 'Your message').fill('Bring an apron.'); await expect(page.getByTestId('v6-sheet-settling')).toHaveCount(0); await page.mouse.click(195, 20); await expect(ask(page)).toBeVisible(); await button(page, 'Keep editing').click();
  await button(page, 'Not now').click(); await expect(ask(page)).toHaveCount(0); await expect(page.getByTestId('v6-sheet')).toHaveCount(0);
});
test('Cancel the class: a typed reason is asked about', async ({ page }) => { await toClass(page); await C.press(page, /^Cancel the class/); await box(page, 'Reason (parents will read it)').fill('The hall is closed'); await asks(page, 'Reason (parents will read it)', 'The hall is closed'); });
test('Correct the name: a changed name is asked about, an unchanged one is not', async ({ page }) => {
  await S.signIn(page, S.SUBJECTS[0], {}); await S.tab(page, 'Students'); await page.getByText(KIDS.drawing[0], { exact: true }).click(); const row = button(page, /^Correct the name/);
  await row.click(); await back(page); await expect(box(page, 'Name')).toHaveCount(0); await expect(ask(page)).toHaveCount(0);
  await row.click(); await box(page, 'Name').fill('Aarav R'); await asks(page, 'Name', 'Aarav R');
});

test('13504: on a slow line, every answer 3 seconds late, step 3 opens after Name your academy', async ({ page }) => {
  test.setTimeout(90_000); await backend(page, { academy: false }); await page.goto('/'); await button(page, 'I already have an account').click();
  await box(page, 'Email').fill('coach@example.test'); await box(page, 'Password').fill('fictional-password'); await button(page, 'Sign in').click();
  await box(page, 'Name').fill('Ananya'); await page.getByRole('checkbox', { name: 'Drawing & Art', exact: true }).click(); await button(page, 'Continue').click(); await expect(page.getByTestId('v6-academy')).toBeVisible();
  await page.evaluate(() => { const w = window as any, inner = w.fetch; w.fetch = async (input: any, init: any) => { if (String(input?.url ?? input).includes('.supabase.co')) await new Promise(r => setTimeout(r, 3000)); return inner(input, init); }; });
  await button(page, 'Continue').click(); await expect(page.getByTestId('v6-b_schedule').or(page.getByTestId('v6-today'))).toBeVisible({ timeout: 60_000 }); await expect(page.getByTestId('v6-b_schedule')).toBeVisible();
});
