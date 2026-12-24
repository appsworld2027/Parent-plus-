// Lane RVB: a stopped message stays stopped when Approve is pressed all the same (Review, own form).
import { test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { b, signIn, sql } from './real';
import * as k from './rvb-kit';
const m = JSON.parse(readFileSync(k.OUT + '../main.json', 'utf8'));
test('press', async ({ page: p }) => {
  p.setDefaultTimeout(8000); await signIn(p, m.owner); await p.getByTestId('v6-today').waitFor({ timeout: 20000 }); const n = () => sql(`select count(*) from observations where academy_id='${m.ac}'`)[0];
  for (const [who, t] of [['Whole group', 'बल्लू ने गाना गाया'], ['Meera', 'मीरा ने बल्लू के साथ गाया'], ['Balvinder Singh', 'बल्लू ने गाना गाया']]) { const was = n(); await k.review(p, who, t); const s = b(p, 'Approve and send'), on = await s.isEnabled(); await k.shot(p, '70-press-' + who.slice(0, 4)); if (on) await s.click(); await p.waitForTimeout(2500); k.say('P', who, 'enabled', on, 'saved', was, '->', n(), (await k.words(p, 500)).slice(0, 330)); }
});
