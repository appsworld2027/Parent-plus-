import { test } from '@playwright/test';
import { go, open, SUBJECTS } from '../identityFixture';
import { see } from './kit';
test('control: the real code', async ({ page }) => { await open(page, SUBJECTS[0], { live: true }); await go(page, 'qr'); await see(page, 'control--qr', 1500); });
