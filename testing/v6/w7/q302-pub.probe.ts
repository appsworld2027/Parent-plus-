// Q302: the coach gives ages, area and a fee note under "Correct what parents read", saves with two quick taps, publishes with two quick taps.
import { test } from '@playwright/test';
import { D, WHO, academy, b, cut, log, settled, sql, visit, walk, words } from './q302-kit';
for (const w of WHO) test(`publish ${w.id}`, async ({ browser }) => {
  const p = await visit(browser, w.id); await walk(p, 'page'); await b(p, /Correct what parents read/).click(); await p.waitForTimeout(400); await p.screenshot({ path: `${D}correct-${w.id}.png` }); log('pub', `${w.id} panel: ${(await words(p)).slice(-700)} CUT ${await cut(p)}`);
  const f = p.getByTestId('v6-correct').locator('input'); await f.nth(0).fill(w.age); await f.nth(1).fill(w.area); if (w.id === 'drawing') await f.nth(2).fill('Rs 1500 a month');
  const save = p.getByTestId('v6-correct').getByRole('button', { name: /Save/ }); await save.dblclick(); await p.waitForTimeout(700); log('pub', `${w.id} toast: ${await p.getByTestId('v6-toast').allInnerTexts()}`); await settled(p);
  await b(p, 'Publish my page').dblclick(); await p.waitForTimeout(1200); log('pub', `${w.id} after: ${await p.getByTestId('v6-toast').allInnerTexts()} ${(await words(p)).slice(0, 700)}`); await settled(p);
  await p.screenshot({ path: `${D}pub-${w.id}.png` }); log('pub', sql(`select row_to_json(x) from (select * from coach_pages where user_id=(select owner_id from academies where id='${academy(w)}')) x`).join().slice(0, 700)); await p.reload(); await settled(p); log('pub', `${w.id} after reload: ${(await words(p)).slice(0, 120)}`);
});
