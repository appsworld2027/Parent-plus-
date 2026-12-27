// V6-SCR-27 Progress storage: supabase/candidates/202612231900_v6_feedback_facts.sql, on a DISPOSABLE in-memory database. Fictional data only.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, otherOwner] = [1, 2, 3].map(id), [academy, foreign, batchA, batchB] = [11, 12, 31, 32].map(id), [ria, dev] = [21, 22].map(id), [one, group, draft, onB] = [71, 72, 73, 74].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const rows = async (q: string) => (await db.query<Record<string, unknown>>(q)).rows;
const code = async (q: string) => { await db.exec('savepoint s'); try { await db.query(q); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return String((e as { code?: string }).code); } };
const facts = (o: string, skills = `array['Focus','Focus',' Balance ']`, mile = 'First cartwheel') => `select public.v6_save_feedback_facts('${o}', ${skills}, '${mile}')`;
const note = (o: string, b: string, who: string, kids: string[], text: string, status = 'recorded') => `select public.save_observation('${academy}','${o}',0,'${b}',null,'${who}',array[${kids.map(k => `'${k}'`).join()}]::uuid[],'${text}','${status}')`;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read']) await db.exec(cand(f));
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access', '202612231900_v6_feedback_facts', '202612231900_v6_feedback_facts']) await db.exec(cand(f)); // the last one twice: re-runnable
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [otherOwner, 'x']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$2,'Fictional Chess')`, [batchA, academy, batchB]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Ria'),($3,$2,'Fictional Dev')`, [ria, academy, dev]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01'),($1,$4,$5,'2020-01-01')`, [academy, ria, batchA, dev, batchB]);
  await as(owner);
  await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]);
  await db.query(note(one, batchA, 'student', [ria], 'Held her balance.')); await db.query(note(group, batchA, 'batch', [ria], 'The group balanced.'));
  await db.query(note(draft, batchA, 'student', [ria], 'Not sent.', 'draft')); await db.query(note(onB, batchB, 'student', [dev], 'Planned ahead.'));
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('what was seen in one child', () => {
  it('is kept once per message, tidied, for the message’s own child', async () => {
    await as(owner); await db.query(facts(one)); await db.query(facts(one, `array['Balance']`, ''));
    expect(await rows('select student_id, skills, milestone from public.feedback_facts')).toEqual([{ student_id: ria, skills: ['Balance'], milestone: '' }]);
  });
  it('a group message and a draft have none (V6-R-26)', async () => { await as(owner); for (const o of [group, draft]) expect(await code(facts(o))).toBe('P0409'); expect(await rows('select 1 from public.feedback_facts')).toEqual([]); });
  it('refuses too many or too long', async () => { await as(owner); expect(await code(facts(one, `array['1','2','3','4','5','6','7','8','9']`))).toBe('22023'); expect(await code(facts(one, `array['${'x'.repeat(61)}']`))).toBe('22023'); expect(await code(facts(one, `'{}'`, 'x'.repeat(301)))).toBe('22023'); });
});
describe('who may', () => {
  it('a staff coach reads the children of their own class only, and cannot write on another’s message', async () => {
    await as(owner); await db.query(facts(one)); await db.query(facts(onB));
    await as(coach); expect(await rows('select student_id from public.feedback_facts')).toEqual([{ student_id: ria }]);
    expect(await code(facts(onB))).toBe('42501'); expect(await code(facts(one))).toBe('42501');
  });
  it('another academy sees and changes nothing; a visitor is refused; nobody writes the table directly', async () => {
    await as(owner); await db.query(facts(one)); expect(await code('delete from public.feedback_facts')).toBe('42501');
    await as(otherOwner); expect(await rows('select 1 from public.feedback_facts')).toEqual([]); expect(await code(facts(one))).toBe('42501');
    await as(null); expect(await code('select 1 from public.feedback_facts')).toBe('42501'); expect(await code(facts(one))).toBe('42501');
  });
});
