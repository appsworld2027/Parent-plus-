import { test } from '@playwright/test';
import { openToday, SUBJECTS } from '../w6-support';
import { say } from './kit';
test('13364 what a screen reader finds on Today', async ({ page }) => { await openToday(page, SUBJECTS[0]); say('13364 tree', (await page.locator('body').ariaSnapshot()).split('\n').filter(l => /heading|main/.test(l)).map(l => l.trim())); say('13364 level 1', await page.getByRole('heading', { level: 1 }).count()); });
