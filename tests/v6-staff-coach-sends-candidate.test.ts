// V6-ACT-51 for an invited coach: supabase/candidates/202612231910_v6_staff_coach_sends.sql, on a DISPOSABLE in-memory database. Fictional data only. V6-R-24, V6-R-26.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, otherOwner] = [1, 2, 3].map(id), [academy, foreign, batchA, batchB] = [11, 12, 31, 32].map(id), [ria, dev] = [21, 22].map(id), [one, mine, draft] = [71, 72, 73].map(id);
let db: PGlite, refusal = '', untouched = false;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const rows = async (q: string) => (await db.query<Record<string, unknown>>(q)).rows;
const code = async (q: string) => { await db.exec('savepoint s'); try { await db.query(q); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return String((e as { code?: string }).code); } };
const note = (o: string, b: string, who: string, kids: string[], text: string, status = 'recorded') => `select public.save_observation('${academy}','${o}',0,'${b}',null,'${who}',array[${kids.map(k => `'${k}'`).join()}]::uuid[],'${text}','${status}')`;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read']) await db.exec(cand(f));
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access']) await db.exec(cand(f));
  // Superseded by the founder: run as it stands, it stops itself and changes nothing (QA-DEF-13384).
  const sender = async () => (await db.query<{ h: string }>(`select md5(prosrc) h from pg_proc where proname = 'queue_parent_feedback'`)).rows[0].h, before = await sender();
  refusal = await db.exec(cand('202612231910_v6_staff_coach_sends')).then(() => 'it ran', e => (e as Error).message); untouched = await sender() === before;
  await db.exec(`set coachplus.run_superseded_1910 = 'only in a disposable test database'`); for (let i = 0; i < 2; i++) await db.exec(cand('202612231910_v6_staff_coach_sends')); // twice: re-runnable
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [otherOwner, 'x']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, owner, foreign, otherOwner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay'),($3,$2,'Fictional Chess')`, [batchA, academy, batchB]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Ria'),($3,$2,'Fictional Dev')`, [ria, academy, dev]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01'),($1,$4,$5,'2020-01-01')`, [academy, ria, batchA, dev, batchB]);
  await as(owner);
  await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batchA]);
  await db.query(note(one, batchA, 'student', [ria], 'Held her balance.'));
  await db.exec('reset role');
}, 60_000);
const queue = (o: string, kids: string[], media = `'{}'`) => `select public.queue_parent_feedback('${academy}','${o}',1,'${o}',array[${kids.map(k => `'${k}'`).join()}]::uuid[],${media}::uuid[])`;
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

it('the file refuses to run where nobody says it is a test: a coach’s message goes to parents only after the owner approves it (QA-DEF-13384)', () => { expect(refusal).toMatch(/superseded and must never be applied/); expect(untouched).toBe(true); });
describe('a coach of the class', () => {
  it('sends the note they wrote, to its own child, once', async () => {
    await as(coach); await db.query(note(mine, batchA, 'student', [ria], 'Tried hard.')); expect(await code(queue(mine, [ria]))).toBe(''); expect(await code(queue(mine, [ria]))).toBe('');
    await db.exec('reset role'); expect(await rows('select student_id from public.parent_feedback_handoffs')).toEqual([{ student_id: ria }]);
  });
  it('cannot send to a child the note is not for, a draft, photos, or a note the owner wrote', async () => {
    await as(coach); await db.query(note(mine, batchA, 'student', [ria], 'Tried hard.')); await db.query(note(draft, batchA, 'student', [ria], 'Not yet.', 'draft'));
    expect(await code(queue(mine, [dev]))).toBe('42501'); expect(await code(queue(draft, [ria]))).toBe('P0409'); expect(await code(queue(mine, [ria], `array['${one}']`))).toBe('42501'); expect(await code(queue(one, [ria]))).toBe('42501');
  });
  it('loses it when the class is no longer theirs', async () => {
    await as(coach); await db.query(note(mine, batchA, 'student', [ria], 'Tried hard.')); await db.exec('reset role'); await db.query('update public.batches set archived_at=now() where id=$1', [batchA]); await as(coach); expect(await code(queue(mine, [ria]))).toBe('42501');
  });
});
describe('another child’s first name (review of #738)', () => {
  // Full names have two parts, so the older whole-name guard alone lets a first name through.
  const rename = async () => { await db.exec('reset role'); await db.query(`update public.students set name='Ria Sharma' where id=$1`, [ria]); await db.query(`update public.students set name='Dev Patel' where id=$1`, [dev]); };
  const said = async (q: string) => { await db.exec('savepoint m'); try { await db.query(q); return ''; } catch (e) { return `${(e as { code?: string }).code} ${(e as Error).message}`; } finally { await db.exec('rollback to savepoint m'); } };
  it.each([['student', 'Ria played with Dev'], ['student', 'ria shared with DEV’s team'], ['batch', 'Dev joined us today'], ['batch', 'Ria led the warm-up']])('a coach’s %s note "%s" is refused, and the refusal repeats no name', async (who, text) => {
    await rename(); await as(coach); await db.query(note(mine, batchA, who, [ria], text)); const no = await said(queue(mine, [ria])); expect(no).toMatch(/^22023 /); expect(no).not.toMatch(/Dev|Ria|Patel|Sharma/i);
    await db.exec('reset role'); expect(await rows('select 1 from public.parent_feedback_handoffs')).toEqual([]);
  });
  it('the child’s own first name, one shared with another child, and part of a longer word are fine', async () => {
    await rename(); await db.query(`update public.students set name='Ria Patel' where id=$1`, [dev]); await as(coach); await db.query(note(mine, batchA, 'student', [ria], 'Ria developed a new idea.')); expect(await code(queue(mine, [ria]))).toBe('');
  });
  it('a child who has left is not counted; the owner’s rule is unchanged', async () => {
    await rename(); await as(owner); await db.query(note(mine, batchA, 'student', [ria], 'Ria played with Dev')); expect(await code(queue(mine, [ria]))).toBe('');
    await db.exec('reset role'); await db.query('update public.students set archived_at=now() where id=$1', [dev]); await as(coach); await db.query(note(draft, batchA, 'student', [ria], 'Ria played with Dev')); expect(await code(queue(draft, [ria]))).toBe('');
  });
});
describe('everyone else', () => {
  it('the owner sends as before; another academy and a visitor are refused', async () => {
    await as(otherOwner); expect(await code(queue(one, [ria]))).toBe('42501'); await as(null); expect(await code(queue(one, [ria]))).toBe('42501'); await as(owner); expect(await code(queue(one, [ria]))).toBe('');
  });
});
