// S-44 browser leg (CP-K5): an urgent safeguarding case whose alert to the owner fails shows "Call them now. In immediate danger, call 112."
// and the screen says it is not an emergency service. Prototype v4 V.support ("Support and safety") and A.opencase. Fictional data; fixture backend.
// The failed alert is simulated by answering the open_support_case_v2 call (the urgent path, D-K5-ALERT) with { alert: 'failed' } (contract in testing/v4/scenarios/S-44-*.md).
import { expect, test, type Page } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedTest } from './blocked';


async function openSupport(page: Page, alert: 'sent' | 'failed') {
  await backend(page, { academy: true, readyClass: true });
  await page.addInitScript((alertState) => {
    const prev = window.fetch.bind(window);
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : (input as Request).url;
      if (raw.includes('/rest/v1/rpc/open_support_case_v2')) { (window as any).__v2 = ((window as any).__v2 ?? 0) + 1; return new Response(JSON.stringify({ id: '00000000-0000-0000-0000-0000000000c1', reference: 'CASE-105', alert: alertState }), { status: 200, headers: { 'content-type': 'application/json' } }); }
      return prev(input, init);
    };
  }, alert);
  await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click();
  await page.getByRole('button', { name: 'Support and safety', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Support and safety', exact: true })).toBeVisible();
}
async function addUrgent(page: Page) {
  await page.getByRole('button', { name: 'Category safety', exact: true }).click();
  await page.getByRole('button', { name: 'Urgency: normal (tap for urgent)', exact: true }).click();
  await page.getByLabel('Case summary', { exact: true }).fill('Child was hurt at pick-up');
  await page.getByRole('button', { name: 'Add case', exact: true }).click();
}
test('S-44 T11 the Support and safety screen states "Not an emergency service. In immediate danger, call 112."', async ({ page }) => {
  await openSupport(page, 'sent');
  await expect(page.getByText('Not an emergency service. In immediate danger, call 112.')).toBeVisible({ timeout: 3000 });
});
blockedTest('P88', 'S-44 T12 urgent case, alert failed: the coach sees "Call them now. In immediate danger, call 112." and no "opened" line', 'V8', async ({ page }) => {
  await openSupport(page, 'failed');
  await addUrgent(page);
  await expect(page.getByText('Call them now. In immediate danger, call 112.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Case CASE-105 opened.')).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__v2 ?? 0), 'the urgent case did not go through open_support_case_v2').toBe(1); // the failed alert came from the v2 stub, not from an unreachable server
});
blockedTest('P88', 'S-44 T13 urgent case, alert sent: the coach sees "Case CASE-105 opened." and no "Call them now"', 'V8', async ({ page }) => {
  await openSupport(page, 'sent');
  await addUrgent(page);
  await expect(page.getByText('Case CASE-105 opened.')).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(/call them now/i)).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__v2 ?? 0), 'the urgent case did not go through open_support_case_v2').toBe(1);
});
