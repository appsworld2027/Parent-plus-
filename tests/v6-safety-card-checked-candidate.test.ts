// P280, S1: supabase/candidates/202612232180_v6_safety_card_checked.sql on a DISPOSABLE in-memory database (PGlite). Fictional data only.
// A safety card is never replaced by somebody who had not read it.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`, [owner, other, parent, academy, foreign, child] = [1, 2, 4, 11, 12, 21].map(id), FILE = '202612232180_v6_safety_card_checked';
let db: PGlite;
const sql = (f: string) => db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : "set request.jwt.claim.sub=''; set role anon;"}`);
/** null when it was saved, otherwise the code and the words of the refusal. */
const attempt = async (q: string, p: unknown[]) => { await db.exec('savepoint e'); try { await db.query(q, p); await db.exec('release savepoint e'); return null; } catch (e) { await db.exec('rollback to savepoint e; release savepoint e'); const { code, message } = e as { code: string; message: string }; return { code, message }; } };
type Card = [string, string] | null;
const save = (now: [string, string], was: Card, who: string | null = owner) => as(who).then(() => attempt('select public.save_safety_card_checked($1,$2,$3,$4,$5)', [child, ...now, was?.[0] ?? null, was?.[1] ?? null]));
const older = (now: [string, string]) => as(owner).then(() => attempt('select public.save_student_safety_card(target_student => $1, contact_text => $2, pickup_text => $3)', [child, ...now]));
const kept = async () => { await db.exec('reset role'); return (await db.query<{ emergency_contact: string; pickup: string }>('select emergency_contact, pickup from public.student_safety_cards')).rows.map(r => [r.emergency_contact, r.pickup]); };
const CHANGED = { code: 'P0409', message: 'This card was changed on another phone' }, FIRST: [string, string] = ['Fictional Aunt 000', 'Grandmother'];

beforeAll(async () => {
  db = await supabaseDatabase(); await db.exec(readFileSync('supabase/migrations/202611280031_student_safety_notes.sql', 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', FILE, FILE]) await sql(f); // twice: safe to run again
}, 60_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => {
  await db.exec('reset role; begin');
  for (const [u, e] of [[owner, 'o'], [other, 'x'], [parent, 'p']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query("insert into public.academies(id,owner_id,name) values($1,$2,'Fictional A'),($3,$4,'Fictional B')", [academy, owner, foreign, other]);
  await db.query("insert into public.students(id,academy_id,name,age_years) values($1,$2,'Tara',9)", [child, academy]);
});
afterEach(async () => { await db.exec('rollback'); });

describe('a card is saved only over the one that was read', () => {
  it('phone A saves a new number; phone B, which had read the old card, changes only the pick-up line: refused, and A’s number stays', async () => {
    expect(await save(FIRST, null)).toBeNull(); expect(await save(['Fictional Uncle 111', 'Grandmother'], FIRST)).toBeNull();
    expect(await save(['Fictional Aunt 000', 'Neighbour'], FIRST)).toEqual(CHANGED); expect(await kept()).toEqual([['Fictional Uncle 111', 'Grandmother']]);
    expect(await save(['Fictional Uncle 111', 'Neighbour'], ['Fictional Uncle 111', 'Grandmother'])).toBeNull(); expect(await kept()).toEqual([['Fictional Uncle 111', 'Neighbour']]); // after the owner has chosen
  });
  it('only the pick-up line was changed elsewhere: also refused', async () => { await save(FIRST, null); await save(['Fictional Aunt 000', ''], FIRST); expect(await save(['Fictional Uncle 111', 'Grandmother'], FIRST)).toEqual(CHANGED); expect(await kept()).toEqual([['Fictional Aunt 000', '']]); });
  it('both phones saw no card: the second is refused', async () => { await save(FIRST, null); expect(await save(['Fictional Uncle 111', ''], null)).toEqual(CHANGED); expect(await kept()).toEqual([FIRST]); });
  it('the card that was read is gone: refused, not made again', async () => { expect(await save(['Fictional Uncle 111', ''], FIRST)).toEqual(CHANGED); expect(await kept()).toEqual([]); });
  it('the same card again, for example after a lost answer, is no quarrel', async () => { await save(FIRST, null); await save(['Fictional Uncle 111', ''], FIRST); expect(await save([' Fictional Uncle 111 ', ' '], FIRST)).toBeNull(); expect(await save(['Fictional Uncle 111', ''], null)).toBeNull(); expect(await kept()).toEqual([['Fictional Uncle 111', '']]); });
  it('nothing or too much is refused before anything else', async () => { for (const bad of [[' ', 'x'], ['x'.repeat(201), ''], ['x', 'y'.repeat(301)]] as [string, string][]) expect((await save(bad, null))?.code).toBe('22023'); expect(await kept()).toEqual([]); });
});
describe('who may', () => {
  it('only the owner; nobody else learns whether there is a card', async () => {
    await save(FIRST, null); for (const who of [other, parent, null]) expect((await save(['Fictional Uncle 111', ''], FIRST, who))?.code, String(who)).toBe('42501'); expect(await kept()).toEqual([FIRST]);
    const rights = await db.query<{ n: string; anon: boolean; everyone: boolean; user: boolean; path: string[] }>("select proname n, has_function_privilege('anon', oid, 'execute') anon, has_function_privilege('authenticated', oid, 'execute') as user, exists(select 1 from aclexplode(proacl) where grantee = 0) everyone, proconfig path from pg_proc where proname in ('save_safety_card_checked','save_student_safety_card') order by 1");
    expect(rights.rows).toEqual(['save_safety_card_checked', 'save_student_safety_card'].map(n => ({ n, anon: false, everyone: false, user: true, path: ['search_path=""'] })));
  });
});
describe('an app from before this', () => {
  it('makes a first card and repeats it, and is refused, not wrong, on a different one', async () => { expect(await older(FIRST)).toBeNull(); expect(await older(FIRST)).toBeNull(); expect(await older(['Fictional Aunt 000', 'Neighbour'])).toEqual(CHANGED); expect(await kept()).toEqual([FIRST]); });
});
