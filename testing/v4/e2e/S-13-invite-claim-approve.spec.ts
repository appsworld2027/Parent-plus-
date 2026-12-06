// S-13 browser leg (CP-G1, CP-G2): the coach reaches Families connected, invites a family, sees the claim and approves or rejects it.
// Prototype v4 copy: 'Families connected', 'Updates are only visible inside Parent Plus.', 'Claim waiting for you', 'Approve', 'Wrong child: reject'.
// Fictional data; fixture backend with the shared families store (families-two-device.ts). The full two-device journey is S-13-two-device-families.spec.ts.
import { expect, test } from '@playwright/test';
import { login } from '../../../e2e/support/backend';
import { coachDevice, familiesStore } from './families-two-device';

test('S-13 T15 the coach opens Families connected and sees the in-app-only line', async ({ context }) => {
  const page = await coachDevice(context, familiesStore()); await login(page);
  await page.getByRole('button', { name: /families connected\. Open Families$/ }).click();
  await expect(page.getByRole('heading', { name: 'Families connected', exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText('Updates are only visible inside Parent Plus.')).toBeVisible({ timeout: 3000 });
});
