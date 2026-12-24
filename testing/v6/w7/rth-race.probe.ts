// Lane RTH, QA-DEF-13497: the two saves cross on the way. Phone B has looked again and its save is on the way when phone A's save arrives.
import { test } from '@playwright/test';
import { box, db, openCard, phone, save, say, shot, sql, st, words, type Way } from './rth-kit';
const PH = process.env.PHASE ?? 'without';
for (const way of ['v6', 'old'] as Way[]) test(`crossing saves ${way}`, async ({ browser }) => {
  test.setTimeout(120_000); const kid = way === 'v6' ? 'Zoya' : 'Tara', T = `${PH}-${way} CROSS`; sql(`delete from student_safety_cards where student_id='${st.kids[kid]}'`); sql(`insert into student_safety_cards(student_id,academy_id,emergency_contact,pickup,updated_by) select '${st.kids[kid]}','${st.ac}','Aunt Test 90000 00001','Only the aunt',owner_id from academies where id='${st.ac}'`);
  const A = await phone(browser), B = await phone(browser); await openCard(A, way, kid); await openCard(B, way, kid);
  let go = () => {}; const held = new Promise<void>(r => { go = r; }); let reached = 0; await B.route(/rpc\/(save_student_safety_card|save_safety_card_checked)/, async r => { if (PH === 'without' && r.request().url().includes('checked')) return r.fallback(); reached++; await held; await r.fallback(); });
  await box(B, 1).fill('Aunt or uncle'); await save(B).click(); await B.waitForTimeout(1200); say(T, 'B on the way', reached, db(kid));
  await box(A, 0).fill('NEW number 90000 00002'); await save(A).click(); await A.waitForTimeout(1200); say(T, 'A saved', db(kid), (await words(A, way)).slice(0, 260)); go(); await B.waitForTimeout(1800); say(T, 'B arrived', db(kid), (await words(B, way)).slice(0, 420)); await shot(B, `${T.replace(' ', '-')}`);
});
