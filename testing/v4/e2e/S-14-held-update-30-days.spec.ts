// S-14 browser leg (CP-G4): the coach sees how many updates are held and for how many families, and the invite screen says they are kept up to 30 days.
// Prototype v4 copy: 'N updates held for M families.' and 'N update(s) are held for this family until they connect (up to 30 days).'
// The `families` screen is not in the coach app yet (P43). Fictional data; fixture backend.
import { expect } from '@playwright/test';
import { backend, login } from '../../../e2e/support/backend';
import { blockedTest } from './blocked';

blockedTest('P43', 'S-14 T22 Families connected shows the held count line for unconnected families', 'V3', async ({ page }) => {
  await backend(page, { academy: true, readyClass: true }); await login(page);
  await expect(page.getByRole('heading', { name: 'Families connected', exact: true })).toBeVisible({ timeout: 3000 });
  await expect(page.getByText(/\d+ updates? held for \d+ famil(y|ies)\./)).toBeVisible({ timeout: 3000 });
});
