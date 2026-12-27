// Lane RTK (round 9): QA-DEF-13497, 13525, 13526, 13527 on the safety card, V6 (door pointed) and the roster screen with V6 off.
// EXPECTED (written first): a line this phone did not change is never called "What you typed" and the newest number stays; "Card saved." only beside words that are saved; Back asks before typed words go; the second save never silently puts the old contact back.
import { test } from '@playwright/test';
import { b, box, db, openCard, phone, save, say, shot, sql, st, words, type Way } from './rtk-kit';
import { back } from './rtd-kit';
const API = /save_safety_card|save_student_safety_card/;
for (const way of ['v6', 'old'] as Way[]) test(`two phones ${way}`, async ({ browser }) => {
  test.setTimeout(200_000); const kid = way === 'v6' ? 'Mira' : 'Kabir'; sql(`delete from student_safety_cards where student_id='${st.kids[kid]}'`);
  const A = await phone(browser), B = await phone(browser); await openCard(A, way, kid);
  await box(A, 0).fill('Aunt Test 90000 00001'); await box(A, 1).fill('Only the aunt'); await save(A).click(); await A.waitForTimeout(1300); say(way, 'FIRST', db(kid));
  await openCard(B, way, kid); await box(A, 0).fill('NEW number 90000 00002'); await save(A).click(); await A.waitForTimeout(1300); say(way, 'A SAVED', db(kid));
  await box(B, 1).fill('Aunt or uncle'); await save(B).click(); await B.waitForTimeout(1700); say(way, '13525 B SAVED (pickup only)', db(kid), 'typed-words shown', await B.getByText('What you typed').count(), await words(B, way)); await box(B, 0).scrollIntoViewIfNeeded(); await shot(B, `13525-${way}-question`);
  if (await save(B).isEnabled()) { await save(B).click(); await B.waitForTimeout(1500); say(way, 'B AGAIN', db(kid), await words(B, way)); await shot(B, `13525-${way}-end`); }
  // neighbours: B changed both; A changed the pick-up line meanwhile
  await box(A, 1).fill('Aunt or neighbour'); await save(A).click(); await A.waitForTimeout(1500); say(way, 'A stale, changed pickup only: B had changed pickup too', db(kid), await words(A, way)); await shot(A, `13525-${way}-same-line`);
  for (const l of ['Who may pick up: use what I typed', 'Emergency contact: use what I typed']) if (await b(A, l).count()) { say(way, 'choice offered', l); await b(A, l).click(); await A.waitForTimeout(300); } await save(A).click(); await A.waitForTimeout(1300); say(way, 'A CHOSE own', db(kid));
  // opened and saved with nothing changed while the other phone changed the number
  await box(B, 0).fill('Third 90000 00003'); if (await save(B).isEnabled()) { await save(B).click(); await B.waitForTimeout(1500); say(way, 'B number only', db(kid), await words(B, way)); if (await save(B).isEnabled()) { await save(B).click(); await B.waitForTimeout(1300); } say(way, 'B after', db(kid)); }
  await save(A).click(); await A.waitForTimeout(1500); say(way, 'A saves with nothing typed', db(kid), await words(A, way));
});
for (const way of ['v6', 'old'] as Way[]) test(`failed save and Back ${way}`, async ({ browser }) => {
  test.setTimeout(150_000); const kid = way === 'v6' ? 'Zoya' : 'Dev'; sql(`delete from student_safety_cards where student_id='${st.kids[kid]}'`); const p = await phone(browser); await openCard(p, way, kid);
  await box(p, 0).fill('Aunt Test 90000 00001'); await save(p).click(); await p.waitForTimeout(1300); say(way, 'saved', db(kid), 'Card saved.', await p.getByText('Card saved.', { exact: true }).count());
  await p.context().setOffline(true); await box(p, 0).fill('Typed 90000 00077'); await p.waitForTimeout(200); say(way, '13526 typed', 'Card saved.', await p.getByText('Card saved.', { exact: true }).count()); await save(p).click(); await p.waitForTimeout(6000); say(way, '13526 failed save', 'Card saved.', await p.getByText('Card saved.', { exact: true }).count(), db(kid), await words(p, way)); await shot(p, `13526-${way}`); await p.context().setOffline(false);
  await box(p, 0).fill('Aunt Test 90000 00001'); await p.waitForTimeout(200); say(way, 'old words typed back', 'Card saved.', await p.getByText('Card saved.', { exact: true }).count());
  await box(p, 0).fill('Typed 90000 00088'); if (way === 'v6') await back(p, 900); else { await b(p, 'Back to students').click(); await p.waitForTimeout(900); }
  say(way, '13527 Back asks', await p.getByText(/without saving|unsaved|not saved/i).count(), 'card still open', await box(p, 0).count(), db(kid), (await p.locator('body').innerText()).replace(/\s*\n\s*/g, ' | ').slice(0, 300)); await shot(p, `13527-${way}`);
  if (way === 'v6') { const stay = p.getByRole('button', { name: /Keep|Stay|Go on/ }).first(); if (await stay.count()) { await stay.click(); await p.waitForTimeout(500); say('stayed', await box(p, 0).inputValue()); } }
});
void API;
