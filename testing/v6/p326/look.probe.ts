// P326: Share your page, Page published, Your page is ready and Your page beside the locked V6.5: my own pictures side by side, and the measured differences.
import { test } from '@playwright/test';
import * as IDN from '../identityFixture';
import { say, OUT } from './kit';
for (const who of IDN.SUBJECTS) for (const [s, live] of [['pubshare', true], ['published', false], ['page', false], ['page', true]] as const) test(`${s} ${live ? 'live' : 'draft'} ${who.id}`, async ({ page, browser }) => { await page.emulateMedia({ reducedMotion: 'reduce' }); await IDN.open(page, who, { live }); await IDN.go(page, s); await page.waitForTimeout(3600); const n = `look-${s}-${live ? 'live' : 'draft'}-${who.id}`; const d = await IDN.compare(page, browser, who, s, f => `${OUT}/shots/${n}-${f}`, live); say(n, d.length ? d : 'no difference measured'); });
