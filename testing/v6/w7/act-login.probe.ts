// Lane ACT: signs an existing coach in again and keeps the state.
import { test } from '@playwright/test';
import { remember } from './act';
import { signIn } from './real';
test('login', async ({ page }) => { const who = process.env.ACT ?? 'main'; await signIn(page, `act-${who}@example.test`); await page.getByTestId(/^v6-(today|b_schedule|a_)/).first().waitFor(); await page.waitForTimeout(800); await remember(page, who); });
