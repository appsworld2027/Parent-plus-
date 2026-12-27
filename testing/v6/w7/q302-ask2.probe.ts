// Q302: an own question with one tap and with two quick taps.
import { test } from '@playwright/test';
import { D, WHO, b, log, mail, secure, sql, words } from './q302-kit';
for (const taps of [1, 2]) test(`own question, ${taps} taps`, async ({ browser }) => {
  const tok = sql(`select token from coach_pages where user_id=(select id from auth.users where email='${mail(WHO[1])}')`)[0], g = await secure(browser, null); await g.goto(`/c/${tok}`); await b(g, 'Ask a question').click(); await g.waitForTimeout(500);
  await g.locator('input').last().fill('Is the teacher qualified?'); if (taps === 1) await b(g, 'Ask').click(); else await b(g, 'Ask').dblclick({ delay: 40 }); await g.waitForTimeout(900); log('ask2', `${taps}: ${(await words(g)).slice(0, 500)}`); await g.screenshot({ path: `${D}own-${taps}.png` });
});
