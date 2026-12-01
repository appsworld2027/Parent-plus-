// Track E: candidate 202612010061 on a DISPOSABLE in-memory Postgres (PGlite). Never touches a hosted database.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, assistant, parent, academy, foreign, batchA, batchB, s1, s2, s3, sOld] = [1, 2, 3, 4, 11, 12, 31, 32, 21, 22, 23, 24].map(id);
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub='${u}'; set role authenticated;` : "set request.jwt.claim.sub=''; set role anon;"}`);
const sql = (f: string) => readFileSync(new URL(`../supabase/candidates/${f}`, import.meta.url), 'utf8');
async function refused(q: string, p: unknown[], code?: string) {
  await db.exec('savepoint e');
  try { await (code ? expect(db.query(q, p)).rejects.toMatchObject({ code }) : expect(db.query(q, p)).rejects.toBeTruthy()); } finally { await db.exec('rollback to savepoint e; release savepoint e'); }
}
const flags = async (ac = academy) => ((await db.query<{ f: string }>('select public.student_safety_flags($1) as f', [ac])).rows.map(r => r.f).sort());
beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync(new URL('../supabase/migrations/202611280031_student_safety_notes.sql', import.meta.url), 'utf8'));
  await db.exec(sql('202611290034_coach_plus_p5.sql')); await db.exec(sql('202611300079_staff_assistant_attendance.sql')); await db.exec(sql('202611300081_assistant_first_marks_only.sql'));
  await db.exec(sql('202612010061_safety_indicator_and_card.sql')); await db.exec(sql('202612010061_safety_indicator_and_card.sql')); // safe to run twice
  await db.exec(sql('202612010062_safety_card_no_consent.sql')); await db.exec(sql('202612010062_safety_card_no_consent.sql')); // K5, safe to run twice
}, 60_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'o@example.test',now(),false),($2,'x@example.test',now(),false),($3,'a@example.test',now(),false),($4,'p@example.test',now(),false)`, [owner, other, assistant, parent]);
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3),($4,$5,$6)', [academy, owner, 'Fictional A', foreign, other, 'Fictional B']);
  await db.query('insert into public.batches(id,academy_id,name) values($1,$2,$3),($4,$2,$5)', [batchA, academy, 'Art', batchB, 'Chess']);
  await db.query('insert into public.students(id,academy_id,name,age_years) values($1,$2,$3,9),($4,$2,$5,10),($6,$2,$7,8),($8,$2,$9,7)', [s1, academy, 'Tara', s2, 'Ravi', s3, 'Meena', sOld, 'Old']);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on,ends_on) values($1,$2,$3,current_date-30,null),($1,$4,$3,current_date-30,null),($1,$5,$6,current_date-30,null),($1,$7,$3,current_date-60,current_date-10)`, [academy, s1, batchA, s2, s3, batchB, sOld]);
  await db.exec('reset role');
  await db.query("insert into public.student_safety_notes(student_id,academy_id,note,updated_by) values($1,$4,'Peanut allergy',$5),($2,$4,'Inhaler',$5),($3,$4,'Asthma',$5)", [s1, s3, sOld, academy, owner]);
  await as(owner); await db.query('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'a@example.test', [batchA]]); await db.exec('reset role');
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

describe('student_safety_flags', () => {
  it('SI-01 owner gets every student with a note, ids only', async () => { await as(owner); expect(await flags()).toEqual([s1, s3, sOld].sort()); });
  it('SI-02 assistant gets only students currently in an assigned batch (not other batches, not ended enrolments)', async () => { await as(assistant); expect(await flags()).toEqual([s1]); });
  it('SI-03 the function returns a uuid, never note text', async () => { await as(assistant); const r = await db.query('select public.student_safety_flags($1) as f', [academy]); expect(JSON.stringify(r.rows)).not.toMatch(/allergy|Inhaler|Asthma/i); });
  it.each([['parent', parent], ['other academy coach', other]])('SI-04 %s is refused', async (_n, u) => { await as(u); await refused('select public.student_safety_flags($1)', [academy], '42501'); });
  it('SI-05 signed out is refused', async () => { await as(null); await refused('select public.student_safety_flags($1)', [academy]); });
  it('SI-06 a revoked assistant is refused', async () => {
    await db.exec('reset role'); await db.exec('update public.academy_assistants set revoked_at = now()'); await as(assistant); await refused('select public.student_safety_flags($1)', [academy], '42501');
  });
  it('SI-07 an assistant of one academy cannot ask for another', async () => { await as(assistant); await refused('select public.student_safety_flags($1)', [foreign], '42501'); });
  it('SI-09 an archived student is not flagged to an assistant (the owner still sees it)', async () => {
    await db.exec('reset role'); await db.query('update public.students set archived_at = now() where id = $1', [s1]);
    await as(assistant); expect(await flags()).toEqual([]); await as(owner); expect(await flags()).toContain(s1);
  });
  it('SI-08an assistant still cannot read the note table', async () => { await as(assistant); expect((await db.query('select 1 from public.student_safety_notes')).rows).toHaveLength(0); });
});
describe('save_student_safety_card', () => {
  const save = (who: string, c = 'Asha 98450 00000', p = 'Grandmother', consent = true, st = s1) => as(who).then(() => db.query('select public.save_student_safety_card($1,$2,$3,$4)', [st, c, p, consent]));
  it('SC-01 owner saves, replaces, and reads the card', async () => { await save(owner); await save(owner, 'Ravi 98450 11111'); expect((await db.query<{ emergency_contact: string }>('select emergency_contact from public.student_safety_cards')).rows).toEqual([{ emergency_contact: 'Ravi 98450 11111' }]); });
  it('SC-02 refused without a contact or when too long (agreement no longer needed, K5)', async () => { await as(owner); await refused("select public.save_student_safety_card($1,'  ','x',true)", [s1], '22023'); await refused("select public.save_student_safety_card($1,'  ','x')", [s1], '22023'); await refused('select public.save_student_safety_card($1,$2,$3)', [s1, 'x'.repeat(201), ''], '22023'); await refused('select public.save_student_safety_card($1,$2,$3)', [s1, 'A', 'y'.repeat(301)], '22023'); });
  it('SC-02b K5 saves without any agreement: 3 arguments, false and null all work, old 4-argument clients too', async () => {
    await as(owner);
    await db.query('select public.save_student_safety_card($1,$2,$3)', [s1, 'Asha 1', 'Gran']);
    await db.query('select public.save_student_safety_card($1,$2,$3,false)', [s1, 'Asha 2', 'Gran']);
    await db.query('select public.save_student_safety_card($1,$2,$3,null)', [s1, 'Asha 3', 'Gran']);
    await db.query('select public.save_student_safety_card($1,$2,$3,true)', [s2, 'Ravi', '']);
    expect((await db.query<{ emergency_contact: string }>('select emergency_contact from public.student_safety_cards order by emergency_contact')).rows.map(r => r.emergency_contact)).toEqual(['Asha 3', 'Ravi']);
  });
  it('SC-02c a card saved before K5 (agreement recorded) stays readable and can be updated', async () => {
    await db.exec('reset role'); await db.query("insert into public.student_safety_cards(student_id,academy_id,emergency_contact,consent_recorded,updated_by) values($1,$2,'Old Asha',true,$3)", [s1, academy, owner]); await as(owner);
    expect((await db.query<{ g: { emergency_contact: string } }>('select public.get_student_safety_card($1) as g', [s1])).rows[0].g.emergency_contact).toBe('Old Asha');
    await db.query('select public.save_student_safety_card($1,$2,$3)', [s1, 'New Asha', '']);
    expect((await db.query<{ emergency_contact: string }>('select emergency_contact from public.student_safety_cards')).rows[0].emergency_contact).toBe('New Asha');
  });
  it('SC-02e K5 new cards store consent_recorded=false (never a fake true); a pre-K5 row stays true; named args as supabase-js sends them', async () => {
    const flag = async (st: string) => (await db.query<{ c: boolean }>('select consent_recorded as c from public.student_safety_cards where student_id=$1', [st])).rows[0].c;
    await db.exec('reset role'); await db.query("insert into public.student_safety_cards(student_id,academy_id,emergency_contact,consent_recorded,updated_by) values($1,$2,'Old',true,$3)", [sOld, academy, owner]); await as(owner);
    await db.query('select public.save_student_safety_card($1,$2,$3)', [s1, 'A', '']); expect(await flag(s1)).toBe(false);
    await db.exec('reset role'); await db.query('delete from public.student_safety_cards where student_id=$1', [s1]); await as(owner);
    await db.query('select public.save_student_safety_card($1,$2,$3,false)', [s1, 'A', '']); expect(await flag(s1)).toBe(false);
    await db.exec('reset role'); await db.query('delete from public.student_safety_cards where student_id=$1', [s1]); await as(owner);
    await db.query('select public.save_student_safety_card($1,$2,$3,null)', [s1, 'A', '']); expect(await flag(s1)).toBe(false);
    await db.query('select public.save_student_safety_card(target_student => $1, contact_text => $2, pickup_text => $3)', [s2, 'Named', 'x']); expect(await flag(s2)).toBe(false);
    expect(await flag(sOld)).toBe(true);
    await db.query('select public.save_student_safety_card($1,$2,$3)', [sOld, 'Old updated', '']); expect(await flag(sOld)).toBe(true);
  });
  it('SC-02d non-owner is still refused without an agreement argument', async () => { await as(assistant); await refused('select public.save_student_safety_card($1,$2,$3)', [s1, 'Asha', 'x'], '42501'); });
  it.each([['assistant', assistant], ['parent', parent], ['other coach', other]])('SC-03 %s cannot save or read', async (_n, u) => {
    await as(u); await refused('select public.save_student_safety_card($1,$2,$3,true)', [s1, 'Asha', 'x'], '42501');
    await db.exec('reset role'); await db.query("insert into public.student_safety_cards(student_id,academy_id,emergency_contact,consent_recorded,updated_by) values($1,$2,'Asha',true,$3)", [s2, academy, owner]); await as(u);
    expect((await db.query('select 1 from public.student_safety_cards')).rows).toHaveLength(0);
  });
  const get = (st = s1) => db.query<{ g: { emergency_contact: string; pickup: string } | null }>('select public.get_student_safety_card($1) as g', [st]);
  it('SC-05 owner reads the saved card; none saved returns null', async () => {
    await as(owner); expect((await get()).rows[0].g).toBeNull(); await save(owner); expect((await get()).rows[0].g).toMatchObject({ emergency_contact: 'Asha 98450 00000', pickup: 'Grandmother' });
  });
  it.each([['assistant', assistant], ['parent', parent], ['other coach', other]])('SC-06 %s cannot read a card', async (_n, u) => {
    await as(owner); await save(owner); await as(u); await refused('select public.get_student_safety_card($1)', [s1], '42501');
  });
  it('SC-07 signed out cannot read a card', async () => { await as(null); await refused('select public.get_student_safety_card($1)', [s1]); });
  it('SC-04over-long contact is refused', async () => { await as(owner); await refused('select public.save_student_safety_card($1,$2,$3,true)', [s1, 'x'.repeat(201), ''], '22023'); });
});
