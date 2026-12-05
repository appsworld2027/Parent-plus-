import { expect, test, type Page } from '@playwright/test';
import path from 'node:path';
import { backend, login } from '../../../../../e2e/support/backend';
// P70 (G6 review P82 N2): Staff and roles in the REAL app shell after D-04 (only the owner manages staff; Admin read-only; Coach has no row).
// Fixture backend with fictional data; the staff membership (my_staff_academy) and the staff list (list_staff) are answered here.
const shots = __dirname;
async function as(page: Page, role: 'owner' | 'admin' | 'coach') {
  await page.clock.setFixedTime(new Date(`${new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())}T10:00:00+05:30`));
  await backend(page, { academy: role === 'owner', readyClass: true });
  await page.addInitScript((role) => {
    const original = window.fetch.bind(window);
    const json = (d: unknown) => new Response(JSON.stringify(d), { status: 200, headers: { 'Content-Type': 'application/json' } });
    window.fetch = async (input, init) => {
      const raw = typeof input === 'string' ? input : input instanceof URL ? input.href : input.url;
      if (raw.includes('/rpc/my_staff_academy')) return json(role === 'owner' ? [] : [{ id: 'academy-test', name: 'Fictional Test Academy', timezone: 'Asia/Kolkata', currency: 'INR', role }]);
      if (raw.includes('/rpc/list_staff')) return json([{ id: 's1', email: 'asha.admin@example.test', role: 'admin', granted_at: '2026-11-01T00:00:00Z', batches: [] },
        { id: 's2', email: 'tara.coach@example.test', role: 'coach', granted_at: '2026-11-02T00:00:00Z', batches: [{ id: '00000000-0000-0000-0000-000000000031', name: 'Fictional Clay Class' }] }]);
      return original(input, init);
    };
  }, role);
  await login(page);
  await expect(page.getByRole('tab', { name: 'Today', exact: true })).toBeVisible({ timeout: 30000 });
  const toast = page.getByText('Dismiss', { exact: true }).first(); if (await toast.isVisible()) await toast.click();
  await page.getByRole('button', { name: 'Open support and diagnostics', exact: true }).click();
}
test('V6 staff owner (real shell)', async ({ page }) => {
  await as(page, 'owner');
  await page.getByText('Staff and roles', { exact: true }).first().click();
  await expect(page.getByText('Admin and coaches', { exact: true })).toBeVisible({ timeout: 15000 });
  await page.waitForTimeout(800); await page.screenshot({ path: path.join(shots, 'app-staff-owner.png') });
});
test('V6 staff admin read-only (real shell)', async ({ page }) => {
  await as(page, 'admin');
  await expect(page.getByText('Only the owner manages staff', { exact: true })).toBeVisible({ timeout: 15000 }); // menu subtitle (N3)
  await page.getByText('Staff and roles', { exact: true }).first().click();
  await expect(page.getByText('Only the owner manages staff.', { exact: true })).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('Admin and coaches', { exact: true })).toHaveCount(0);
  await page.waitForTimeout(800); await page.screenshot({ path: path.join(shots, 'app-staff-admin.png') });
});
test('V6 staff coach: no Staff row in the menu (real shell)', async ({ page }) => {
  await as(page, 'coach');
  await expect(page.getByText('Staff and roles', { exact: true })).toHaveCount(0);
  await page.waitForTimeout(800); await page.screenshot({ path: path.join(shots, 'app-staff-coach-hidden.png') });
});
