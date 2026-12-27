// 13431 Try at home; 14221 the avatar's things.
import { test } from '@playwright/test';
import { SUBJECTS, signIn as people, tab, button } from '../studentsBackend';
import { go, open, SUBJECTS as ID } from '../identityFixture';
import { see, say } from './kit';
for (const who of SUBJECTS) test(`13431 ${who.id}`, async ({ page }) => { await people(page, who); await tab(page, 'Feedback'); await see(page, `13431--${who.id}`);
  await button(page, /Quick|⚡/).first().click({ timeout: 2500 }).catch(() => undefined); await see(page, `13431--quick-${who.id}`); const v = await page.locator('input,textarea').evaluateAll(els => els.map(e => [e.getAttribute('aria-label'), (e as HTMLInputElement).value, (e as HTMLInputElement).placeholder])); say(`13431--fields-${who.id}`, v); });
for (const code of ['handwriting', 'chess', 'maths', 'storytelling', 'drawing', 'phonetics']) test(`14221 ${code}`, async ({ page }) => { await open(page, { ...ID[0], id: code } as never, { live: true }); await go(page, 'wa'); await see(page, `14221--wa-${code}`, 1500); });
