// V7 S-42 (G7 finding HIGH, P98): families must actually receive the camp cancellation notice inside Parent Plus.
// Disposable in-memory Postgres (PGlite); never a live project; fictional data only.
// A parent reads a workshop_notices row only through an ACTIVE parent_coach_links row for the same academy and student.
// Strangers, a parent whose link ended, a parent linked to another child and another academy's coach read 0 rows.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, stranger, otherCoach, oldParent, siblingParent] = [1, 2, 3, 4, 5, 6].map(id);
const [academy, otherAcademy, camp, otherCamp] = [11, 12, 81, 82].map(id);
const [kid, oldKid, siblingKid, otherKid] = [21, 22, 23, 24].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const notices = async () => (await db.query<{ student_id: string; kind: string }>('select student_id, kind from public.workshop_notices order by student_id')).rows;

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611300073_followups.sql', '202612010071_fee_invoice_disputes.sql', '202612051400_money_v5.sql', '202612051600_workshops.sql', '202612061100_workshop_notices_parent_read.sql'])
    await db.exec(readFileSync(`supabase/candidates/${f}`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [stranger, 's'], [otherCoach, 'o'], [oldParent, 'q'], [siblingParent, 'r']] as const)
    await db.query('insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio'),($3,$4,'Other Studio')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$5,'Camp Child A'),($2,$5,'Camp Child B'),($3,$5,'Camp Child C'),($4,$6,'Other Child')`, [kid, oldKid, siblingKid, otherKid, academy, otherAcademy]);
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','F1'),($3,$4,'Old Parent','F2'),($5,$6,'Sibling Parent','F3')`, [id(51), parent, id(52), oldParent, id(53), siblingParent]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'A'),($3,$4,'B'),($5,$6,'C')`, [id(61), id(51), id(62), id(52), id(63), id(53)]);
  await db.exec('set session_replication_role = replica');
  // parent: active link to kid; oldParent: ENDED link to oldKid; siblingParent: active link to siblingKid (not enrolled in the camp).
  await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id,active)
    values ($1,$2,$3,$4,$5,'p@example.test',now(),$6,$7,true),($1,$8,$9,$10,$11,'q@example.test',now(),$6,$12,false),($1,$13,$14,$15,$16,'r@example.test',now(),$6,$17,true)`,
    [academy, kid, id(51), id(61), parent, coach, id(71), oldKid, id(52), id(62), oldParent, id(72), siblingKid, id(53), id(63), siblingParent, id(73)]);
  await db.exec('set session_replication_role = origin');
  await as(coach);
  await db.query('select public.create_workshop($1,$2,$3,$4::date,$5::date,$6,$7::bigint,$8::bigint)', [academy, camp, 'Clay holiday camp', '2026-12-21', '2026-12-23', 10, 200000, 30000]);
  for (const [n, k] of [[1, kid], [2, oldKid]] as const) await db.query('select public.enrol_in_workshop($1,$2,$3,$4,$5)', [academy, camp, k, true, id(900 + n)]);
  await db.query('select public.cancel_workshop($1,$2,$3)', [academy, camp, 'Studio closed']);
  await as(otherCoach);
  await db.query('select public.create_workshop($1,$2,$3,$4::date,$5::date,$6,$7::bigint,$8::bigint)', [otherAcademy, otherCamp, 'Other camp', '2026-12-21', '2026-12-22', 5, 100000, 0]);
  await db.query('select public.enrol_in_workshop($1,$2,$3,$4,$5)', [otherAcademy, otherCamp, otherKid, false, id(950)]);
  await db.query('select public.cancel_workshop($1,$2,$3)', [otherAcademy, otherCamp, 'Closed']);
}, 120_000);
afterAll(async () => { await db?.close(); });

describe('S-42 cancellation notice reaches the linked family in the app (workshop_notices parent read)', () => {
  it('the linked parent reads exactly the notice for their own child', async () => {
    await as(parent);
    expect(await notices()).toEqual([{ student_id: kid, kind: 'cancelled' }]);
  });
  it('the notice carries ids, kind and dates only: no child name, reason, fee or any child content column', async () => {
    await as(parent);
    const cols = (await db.query<{ column_name: string }>(`select column_name from information_schema.columns where table_schema='public' and table_name='workshop_notices' order by column_name`)).rows.map(r => r.column_name);
    expect(cols).toEqual(['academy_id', 'created_at', 'id', 'kind', 'student_id', 'workshop_id']);
  });
  it('a stranger, a parent whose link ended and a parent of a child not in the camp read 0 rows', async () => {
    for (const u of [stranger, oldParent, siblingParent]) { await as(u); expect((await notices()).length, u).toBe(0); }
  });
  it('another academy coach reads only their own academy notice, never this one', async () => {
    await as(otherCoach); expect(await notices()).toEqual([{ student_id: otherKid, kind: 'cancelled' }]);
  });
  it('the owner still reads all notices of the academy (2 enrolled children)', async () => {
    await as(coach); expect((await notices()).length).toBe(2);
  });
  it('the parent cannot write, change or delete a notice', async () => {
    await as(parent);
    for (const sql of [`insert into public.workshop_notices(academy_id,workshop_id,student_id,kind) values ('${academy}','${camp}','${kid}','cancelled')`, `update public.workshop_notices set kind='cancelled'`, 'delete from public.workshop_notices'])
      await expect(db.query(sql)).rejects.toMatchObject({ code: '42501' });
  });
  it('anon reads nothing', async () => {
    await db.exec('reset role; set role anon;');
    await expect(db.query('select * from public.workshop_notices')).rejects.toMatchObject({ code: '42501' });
  });
});
