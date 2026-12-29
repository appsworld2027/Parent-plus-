// The browser's Back behaves like the phone's Back (Q280 round 2): it closes an open sheet, then goes one screen back, and never leaves Coach Plus while something is behind.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import * as S from './studentsBackend';
import { SUBJECTS, button, openMenu, openToday } from './w6-support';

const at = (page: Page, route: string) => expect(page.getByTestId(`v6-${route}`)).toBeVisible();
const inApp = (page: Page) => expect(page).toHaveURL(/127\.0\.0\.1|localhost/);
/** As the button of the browser: it does not wait for a page to load, because none does. */
const back = async (page: Page) => { await page.evaluate(() => { setTimeout(() => history.back()); }); };
/** Until the history has settled. */
const depth = (page: Page, n: number) => expect.poll(() => page.evaluate(() => history.state?.v6 ?? 0)).toBe(n);

test('Back returns screen by screen to Today, and only then leaves', async ({ page }) => {
  await openToday(page, SUBJECTS[0]); await depth(page, 0);
  await openMenu(page); await button(page, /Growth/).click(); await at(page, 'growth'); await button(page, /At a glance/i).first().click(); await at(page, 'glance'); await depth(page, 3);
  await back(page); await at(page, 'growth'); await back(page); await at(page, 'menu'); await back(page); await at(page, 'today'); await depth(page, 0);
  await page.goBack().catch(() => undefined); await expect(page).toHaveURL('about:blank');
});
test('Back from a tab returns to Today; the app’s own Back and the tabs leave no empty press behind', async ({ page }) => {
  await openToday(page, SUBJECTS[0]);
  const tab = (name: string) => page.getByTestId('v6-bottombar').getByRole('button', { name, exact: true }).click();
  await tab('Classes'); await at(page, 'classes'); await back(page); await at(page, 'today');
  await openMenu(page); await button(page, 'Back').click(); await at(page, 'today'); await depth(page, 0);
  await openMenu(page); await button(page, /Settings/).click(); await at(page, 'settings'); await tab('Students'); await at(page, 'students'); await depth(page, 1);
  await back(page); await at(page, 'today'); await depth(page, 0);
});
test('Back closes an open sheet and nothing else', async ({ page }) => {
  await S.signIn(page, S.SUBJECTS[0], { data: S.people(S.SUBJECTS[0], {}) }); await S.tab(page, 'Students'); await page.getByText('Aarav', { exact: true }).click(); await at(page, 'student'); await button(page, 'Next steps').click(); await button(page, /Connect Aarav’s parent$/).click();
  const sheet = page.getByTestId('v6-sheet'); await expect(sheet).toBeVisible();
  await back(page); await expect(sheet).toHaveCount(0); await at(page, 'student');
  await back(page); await at(page, 'students'); await inApp(page);
});
test('Back asks before unsaved work is lost; Back again keeps it; Leave goes one screen back', async ({ page }) => {
  await openToday(page, SUBJECTS[0]); await button(page, /Add Students/i).first().click(); await at(page, 'addstudents'); await page.getByRole('textbox').first().fill('Fictional Asha');
  await back(page); const ask = page.getByText('Leave without saving?', { exact: true }); await expect(ask).toBeVisible();
  await back(page); await expect(ask).toHaveCount(0); await at(page, 'addstudents'); await expect(page.getByRole('textbox').first()).toHaveValue('Fictional Asha');
  await back(page); await button(page, 'Leave').click(); await at(page, 'today'); await depth(page, 0);
});
test('Back inside one screen goes back one step of it', async ({ page }) => {
  await openToday(page, SUBJECTS[0], { tables: { family_messages: [], family_thread_states: [] }, rpcs: { mark_family_thread_read: true, list_message_inbox: [{ link_id: 'l1', student_id: 'k1', student_name: 'Mira S', side: 'coach', last_sender: 'parent', last_body: 'Will there be class on Friday?', last_at: '2026-12-21T03:00:00Z', unread_count: 1, thread_open: true }] } });
  await button(page, 'Notifications').click(); await at(page, 'notif'); await page.getByText(/Mira S/).first().click(); await expect(page.getByText('Messages', { exact: true }).first()).toBeVisible();
  await back(page); await expect(page.getByRole('heading', { name: 'Notifications' }).or(page.getByText('Notifications', { exact: true })).first()).toBeVisible(); await at(page, 'notif');
  await back(page); await at(page, 'today');
});
test('Forward does not break it, and a reload opens Today with nothing behind', async ({ page }) => {
  await openToday(page, SUBJECTS[0]); await openMenu(page); await button(page, /Settings/).click(); await at(page, 'settings');
  await back(page); await at(page, 'menu'); await page.evaluate(() => { setTimeout(() => history.forward()); }); await page.waitForTimeout(300); await at(page, 'menu'); await depth(page, 1);
  await page.reload(); await at(page, 'today'); await depth(page, 0);
});
test('before sign-in: Back from the form returns to Welcome, from the password page to Sign in', async ({ page }) => {
  await backend(page, { academy: false }); await page.goto('/'); await button(page, 'I already have an account').click(); await expect(page.getByTestId('v6-account')).toBeVisible();
  await button(page, 'Forgot password?').click(); await expect(page.getByTestId('v6-recover')).toBeVisible();
  await back(page); await expect(page.getByTestId('v6-account')).toBeVisible(); await back(page); await expect(button(page, 'I already have an account')).toBeVisible();
});
test('in setup: Back returns from the academy to the profile with what was typed, then asks before signing out', async ({ page }) => {
  await backend(page, { academy: false }); await page.goto('/'); await button(page, 'I already have an account').click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await button(page, 'Sign in').click(); await at(page, 'profile');
  await page.getByLabel('Name', { exact: true }).fill('Ananya'); await page.getByRole('checkbox', { name: 'Drawing & Art', exact: true }).click(); await button(page, 'Continue').click(); await at(page, 'academy');
  await back(page); await at(page, 'profile'); await expect(page.getByLabel('Name', { exact: true })).toHaveValue('Ananya');
  await back(page); await expect(page.getByText('Sign out?', { exact: true })).toBeVisible(); await back(page); await expect(page.getByText('Sign out?', { exact: true })).toHaveCount(0); await at(page, 'profile');
});
