// V6-XSC-05 the resend button on Sign in, 07 Reconnect, 09 Assistant access and 11 Crash. V6 draws none of them, so the look rules are measured (extra-rules.ts).
// What they do is tested in tests/component/v6extra-access.test.tsx.
import { expect, test, type Page } from '@playwright/test';
import { backend } from '../../e2e/support/backend';
import { SIZES, rules } from './extra-rules';
import { button, openMenu, openToday } from './w6-support';

/** Signs in; `answers`: the reply per request name, before the fixture's own. */
const signIn = async (page: Page, options: Parameters<typeof backend>[1], answers: Record<string, { status: number; body: unknown }> = {}, path = '/') => {
  await backend(page, options);
  await page.addInitScript(all => { const w = window as any, inner = w.fetch.bind(w); w.__answers = all; w.fetch = async (i: any, n: any) => { const name = new URL(typeof i === 'string' ? i : i.url ?? String(i), location.origin).pathname.split('/').pop()!, a = w.__answers[name]; return a ? new Response(JSON.stringify(a.body), { status: a.status, headers: { 'Content-Type': 'application/json' } }) : inner(i, n); }; }, answers);
  await page.goto(path); const start = button(page, 'I already have an account'); if (await start.waitFor({ timeout: 4000 }).then(() => true, () => false)) await start.click();
  await page.getByLabel('Email', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('fictional-password'); await button(page, 'Sign in').click();
};
// Reconnect and assistant access open before a coach's text size is known: one size, three widths.
test('Reconnect: look rules; Retry opens the app', async ({ page }, info) => {
  await signIn(page, { academy: true }, { academies: { status: 500, body: { message: 'private schema failure' } } }); await expect(page.getByTestId('v6-reconnect')).toBeVisible(); await expect(page).toHaveTitle('Let’s reconnect · Coach Plus'); /* the phone is online here: no word about the connection (review P284) */ await expect(page.getByText('private schema failure')).toHaveCount(0);
  await rules(page, '[data-testid=v6-reconnect]', { shot: w => info.outputPath(`reconnect-${w}.png`) });
  await page.evaluate(() => { (window as any).__answers = {}; }); await button(page, 'Retry').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
test('Assistant access that cannot be checked: look rules; Try again opens setup', async ({ page }, info) => {
  await signIn(page, { academy: false }, { assistant_my_access: { status: 500, body: { message: 'x' } } }); await expect(page.getByText('Your access could not be checked. Nothing was changed.')).toBeVisible();
  await rules(page, '[data-testid=v6-access]', { shot: w => info.outputPath(`access-${w}.png`) });
  await page.evaluate(() => { (window as any).__answers = {}; }); await button(page, 'Try again').click(); await expect(page.getByTestId('v6-profile')).toBeVisible();
});
test('An invitation that was not accepted: the reason stands above setup', async ({ page }, info) => {
  await signIn(page, { academy: false }, { redeem_assistant_invite: { status: 400, body: { message: 'x' } } }, `/?assistant_invite=${'ab'.repeat(32)}`); await expect(page.getByTestId('v6-invite-note')).toBeVisible(); await expect(page.getByTestId('v6-profile')).toBeVisible();
  await rules(page, '[data-testid=v6-invite-note]', { shot: w => info.outputPath(`note-${w}.png`) });
});
for (const size of SIZES) test(`Crash: look rules, ${size} text; Try again reopens the app`, async ({ page }, info) => {
  // An enquiry without its message, which the database never sends: opening it fails while it is drawn.
  await openToday(page, undefined, { size, tables: { visitor_requests: [{ id: 'v1', name: 'Priya', created_at: '2026-12-21T03:00:00Z' }] } }); await openMenu(page); await button(page, /Enquiries/).click(); await button(page, /^Reply to/).last().click();
  await expect(page.getByTestId('v6-crash')).toBeVisible(); await rules(page, '[data-testid=v6-crash]', { shot: w => info.outputPath(`crash-${w}.png`) });
  await button(page, 'Try again').click(); await expect(page.getByTestId('v6-today')).toBeVisible();
});
test('Sign in, an address that is not confirmed: the resend button is drawn as the other buttons', async ({ page }, info) => {
  await signIn(page, { academy: true }, { token: { status: 400, body: { code: 'email_not_confirmed', error_code: 'email_not_confirmed', msg: 'Email not confirmed' } } });
  await expect(button(page, /^Resend/)).toBeVisible(); await rules(page, '[data-testid=v6-account]', { shot: w => info.outputPath(`resend-${w}.png`) });
});
