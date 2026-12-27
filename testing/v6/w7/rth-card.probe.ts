// Lane RTH, QA-DEF-13497: two phones on one safety card, in V6 (door pointed) and in the roster screen of the app with V6 off. PHASE=without|with says whether 202612232180 is applied.
import { test, type Page } from '@playwright/test';
import { b, box, db, openCard, phone, save, say, shot, sql, st, words, type Way } from './rth-kit';
const PH = process.env.PHASE ?? 'without';
for (const way of ['v6', 'old'] as Way[]) test(`first, change, two phones ${way}`, async ({ browser }) => {
  test.setTimeout(150_000); const kid = way === 'v6' ? 'Mira' : 'Kabir', T = `${PH}-${way}`; sql(`delete from student_safety_cards where student_id='${st.kids[kid]}'`);
  const A = await phone(browser), B = await phone(browser); await openCard(A, way, kid);
  await box(A, 0).fill('Aunt Test 90000 00001'); await box(A, 1).fill('Only the aunt'); await save(A).click(); await A.waitForTimeout(1300); say(T, 'FIRST', db(kid), await words(A, way));
  await box(A, 1).fill('Aunt or uncle'); await save(A).click(); await A.waitForTimeout(1300); say(T, 'CHANGE', db(kid), await words(A, way));
  await openCard(B, way, kid); say(T, 'B OPENED', await words(B, way));
  await box(A, 0).fill('NEW number 90000 00002'); await save(A).click(); await A.waitForTimeout(1300); say(T, 'A SAVED', db(kid), await words(A, way));
  await box(B, 1).fill('Aunt, uncle or neighbour'); await save(B).click(); await B.waitForTimeout(1700); say(T, 'B SAVED', db(kid), await words(B, way)); await B.getByText('This card was changed').first().scrollIntoViewIfNeeded().catch(() => {}); await shot(B, `${T}-question`);
  for (const f of ['Emergency contact: use what is on the card', 'Who may pick up: use what I typed']) if (await b(B, f).count()) { await b(B, f).click(); await B.waitForTimeout(250); } else say('!! no choice', f);
  say(T, 'CHOSEN', db(kid), await words(B, way)); await save(B).click(); await B.waitForTimeout(1500); say(T, 'B AGAIN', db(kid), await words(B, way)); await shot(B, `${T}-end`);
});
