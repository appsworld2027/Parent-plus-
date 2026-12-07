// S-14 browser leg (CP-G4): the coach sees how many updates are held and for how many families, and the invite screen says they are kept up to 30 days.
// Prototype v4 copy: 'N updates held for M families.' and 'N update(s) are held for this family until they connect (up to 30 days).'
// Fictional data; fixture backend with the shared families store (families-two-device.ts). Held delivery on connect: S-13-two-device-families.spec.ts.
import { expect, test } from '@playwright/test';
import { login } from '../../../e2e/support/backend';
import { coachDevice, familiesStore } from './families-two-device';

test('S-14 T22 Families connected shows the held count line for unconnected families', async ({ context }) => {
  const page = await coachDevice(context, familiesStore()); await login(page);
  await page.getByRole('button', { name: /families connected\. Open Families$/ }).click();
  await expect(page.getByRole('heading', { name: 'Families connected', exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(/\d+ updates? held for \d+ famil(y|ies)\./)).toBeVisible({ timeout: 3000 });
});
