// S-13 browser leg (CP-G1, CP-G2): the coach reaches Families connected, invites a family, sees the claim and approves or rejects it.
// Prototype v4 copy: 'Families connected', 'Updates are only visible inside Parent Plus.', 'Claim waiting for you', 'Approve', 'Wrong child: reject'.
// The `families` screen is not in the coach app yet (P43), so this leg fails on the missing heading. Fictional data; fixture backend.
import { expect } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedTest } from './blocked';

blockedTest('P43', 'S-13 T15 the coach opens Families connected and sees the in-app-only line', 'V3', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('heading', { name: 'Families connected', exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Updates are only visible inside Parent Plus.')).toBeVisible({ timeout: 3000 });
});
