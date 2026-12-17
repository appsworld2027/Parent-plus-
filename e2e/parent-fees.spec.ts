// QA-DEF-2001 / S-29 parent leg (P117): the parent sees the child's open invoice, the coach's UPI link and "I have paid" in Parent Plus.
// Fictional data; the coach link and the fee RPCs are simulated in the page. Database rules: tests/parent-fee-invoices-db.test.ts.
import { expect, test, type Page } from '@playwright/test';
import { parentBackend } from './support/parentBackend';

async function loginParent(page: Page) { await page.goto('/parent'); await expect(page.getByText('Welcome to Parent Plus', { exact: true })).toBeVisible(); await page.getByLabel('Email address', { exact: true }).fill('coach@example.test'); await page.getByLabel('Password', { exact: true }).fill('FictionalParentPassword123'); await page.getByRole('button', { name: 'Sign in', exact: true }).click(); await expect(page.getByLabel('Your parent name', { exact: true })).toBeVisible(); }
async function family(page: Page) { await page.getByLabel('Your parent name', { exact: true }).fill('Fictional Parent'); await page.getByLabel('Family name', { exact: true }).fill('Fictional Family'); await page.getByRole('button', { name: 'Create my family space', exact: true }).click(); await page.getByRole('button', { name: 'Add my first child', exact: true }).click(); await page.getByLabel('Child name', { exact: true }).fill('Fictional Family Ria'); await page.getByLabel('Birth date (optional)', { exact: true }).fill('2018-04-12'); await page.getByRole('button', { name: 'Save child', exact: true }).click(); await expect(page.getByRole('tab', { name: 'Choose child Fictional Family Ria', exact: true })).toBeVisible(); }

async function setup(page: Page, mode: 'one' | 'none' | 'fail') {
  await parentBackend(page);
  await page.addInitScript(mode => {
    const original = window.fetch.bind(window);
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
    const claims = (): string[] => JSON.parse(sessionStorage.getItem('__fee_claims') ?? '[]');
    (window as any).__claims = () => claims();
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      const kids = (JSON.parse(sessionStorage.getItem('__fictional_parent') ?? '{}').children ?? []) as { id: string }[];
      const link = kids.length ? [{ id: 'link-1', academy_id: 'academy-1', student_id: 'student-1', child_id: kids[0].id, active: true, academy_name: 'Fictional Clay Studio', student_name: 'Ria (coach record)' }] : [];
      if (raw.includes('/parent_coach_links') || raw.includes('/rpc/get_parent_coach_connections')) return json(link);
      if (raw.includes('/rpc/list_parent_fee_invoices')) {
        if (mode === 'fail') return json({ message: 'Fictional failure' }, 500);
        return json(mode === 'one' ? [{ invoice_id: 'inv-1', student_id: 'student-1', academy_id: 'academy-1', academy_name: 'Fictional Clay Studio', billing_month: '2026-12-01', due_on: '2026-12-10', balance_paise: 150000, open_claim: claims().length > 0 }, { invoice_id: 'inv-9', student_id: 'student-9', academy_id: 'academy-1', academy_name: 'Fictional Clay Studio', billing_month: '2026-12-01', due_on: '2026-12-10', balance_paise: 990000, open_claim: false }] : []);
      }
      if (raw.includes('/rpc/get_fee_payment_target')) return json({ invoice_id: 'inv-1', amount_paise: 150000, vpa: 'coach@examplebank', payee: 'Fictional Clay Studio', note: 'Clay Juniors 2026-12', open_claim: false });
      if (raw.includes('/rpc/claim_fee_paid')) { sessionStorage.setItem('__fee_claims', JSON.stringify([...claims(), String(init?.body ?? '')])); return json('claim-1'); }
      if (raw.includes('/rpc/confirm_upi_claim')) throw new Error('A parent must never confirm a payment');
      return original(input, init);
    };
  }, mode);
  await loginParent(page); await family(page); await page.reload();
  await expect(page.getByRole('tab', { name: 'Choose child Fictional Family Ria', exact: true })).toBeVisible();
}

test('S-29 P1 the parent pays by UPI link and says "I have paid"; the invoice is not marked paid', async ({ page }) => {
  await setup(page, 'one');
  await expect(page.getByText('December 2026 · ₹1,500', { exact: true })).toBeVisible({ timeout: 10000 });
  await expect(page.getByText('₹9,900')).toHaveCount(0);
  await page.getByRole('button', { name: 'Pay ₹1,500 by UPI', exact: true }).click();
  // QA-DEF-6435: a friendly Pay button with the payee and UPI id; the raw upi:// link text is never shown.
  await expect(page.getByRole('button', { name: 'Pay ₹1,500 in your UPI app', exact: true })).toBeVisible();
  await expect(page.getByTestId('upi-payee')).toContainText('coach@examplebank');
  await expect(page.getByText('upi://')).toHaveCount(0);
  const paid = page.getByRole('button', { name: 'I have paid', exact: true });
  await paid.click();
  await expect(page.getByText('Sent. The coach will check and confirm.', { exact: true })).toBeVisible();
  const claims = await page.evaluate(() => (window as any).__claims() as string[]);
  expect(claims.length).toBe(1);
  expect(claims[0]).toContain('inv-1');
  await page.reload();
  await expect(page.getByText('You said this is paid. Waiting for the coach to confirm.', { exact: true })).toBeVisible({ timeout: 10000 });
});
test('S-29 P2 nothing due says so', async ({ page }) => {
  await setup(page, 'none');
  await expect(page.getByText('Nothing is due for Fictional Family Ria.', { exact: true })).toBeVisible({ timeout: 10000 });
});
test('S-29 P3 a failed fee read offers Retry fees', async ({ page }) => {
  await setup(page, 'fail');
  await expect(page.getByText('Fees could not be loaded.', { exact: true })).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole('button', { name: 'Retry fees', exact: true })).toBeVisible();
});
