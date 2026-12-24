// Lane RUB: QA-DEF-13735, both pictures of the WhatsApp kit (own picture and group picture) with a child of the coach's own name. EXPECTED: both are made.
import { appendFileSync } from 'node:fs';
import { test } from '@playwright/test';
import { SUBJECTS, button, go, open } from '../identityFixture';
import { EV } from './rub-kit';
for (const child of ['Ananya Sen', 'Ananya']) test(`whatsapp ${child}.`, async ({ page }) => { await open(page, SUBJECTS[0], { live: true, addressDropped: true, childName: child } as never); await go(page, 'wa'); await page.waitForTimeout(900); const got: string[] = []; page.on('download', d => { got.push(d.suggestedFilename()); void d.saveAs(`/tmp/claude-0/s/088294314898/scratchpad/rub/two-${d.suggestedFilename()}`); });
  await button(page, 'Share').click(); await page.waitForTimeout(6000); const t = `WhatsApp kit, child ${child}, coach Ananya: ${got.join(', ') || 'NO FILE'}`; console.log(t); appendFileSync(`${EV}Q280K2-13735--log.txt`, t + '\n'); });
