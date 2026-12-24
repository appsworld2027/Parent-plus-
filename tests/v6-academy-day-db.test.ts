// Who is in a class today follows the academy's own day: supabase/candidates/202612231990_v6_academy_day.sql on a DISPOSABLE in-memory database. Fictional names only.
// 01:30 on 24 December in India is still 23 December in UTC. DAY_RED=1 runs it without the file, to show what the database answers today.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const RED = process.env.DAY_RED === '1';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, assistant, academy, batch, tara, gone, starts, note, contact] = [1, 2, 3, 11, 31, 21, 22, 23, 41, 61].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const col = async (sql: string) => ((await db.query<Record<string, string>>(sql)).rows).map(r => Object.values(r)[0]).sort();
beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-23T20:00:00Z'));
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611270022_verified_email_gate', '202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612020010_enrolment_pause_resume', '202612040010_voice_notes', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read']) await db.exec(cand(f));
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  await db.exec('alter table public.batches add column if not exists capacity integer check (capacity is null or capacity between 1 and 500)');
  for (const f of ['202612070330_staff_admin_read', '202612161010_fb16_spaces', '202612161020_fb16_links_invites', '202612161030_fb16_pending_changes', '202612171200_staff_coach_access', '202612202335_staff_coach_read_gaps', ...(RED ? [] : ['202612231990_v6_academy_day', '202612231990_v6_academy_day'])]) await db.exec(cand(f)); // the last twice: re-runnable
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c'], [assistant, 's']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.exec(`insert into public.academies(id,owner_id,name,timezone) values ('${academy}','${owner}','Fictional A','Asia/Kolkata');
    insert into public.batches(id,academy_id,name) values ('${batch}','${academy}','Fictional Clay');
    insert into public.students(id,academy_id,name) values ('${tara}','${academy}','Fictional Tara'),('${gone}','${academy}','Fictional Gone'),('${starts}','${academy}','Fictional Starts');
    insert into public.enrolments(academy_id,student_id,batch_id,starts_on,ends_on) values ('${academy}','${tara}','${batch}','2026-01-01',null),('${academy}','${gone}','${batch}','2026-01-01','2026-12-23'),('${academy}','${starts}','${batch}','2026-12-24',null);
    insert into public.student_contacts(id,academy_id,student_id,name,phone) values ('${contact}','${academy}','${gone}','Gone Parent','+910000000001');
    insert into public.student_safety_notes(student_id,academy_id,note,updated_by) values ('${tara}','${academy}','Fictional allergy','${owner}'),('${gone}','${academy}','Fictional inhaler','${owner}');
    insert into public.academy_assistants(id,academy_id,user_id,granted_by,expires_at) values ('${id(71)}','${academy}','${assistant}','${owner}',now()+interval '9 days');
    insert into public.academy_assistant_batches(assistant_id,academy_id,batch_id) values ('${id(71)}','${academy}','${batch}');`);
  await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batch]);
  await db.query(`select public.create_voice_note($1,$2,null,12,'audio/webm')`, [academy, batch]);
  await db.exec(`reset role; update public.voice_notes set id='${note}'; insert into public.academy_links(academy_id,coach_user_id,status) values ('${academy}','${coach}','active') on conflict do nothing;`);
}, 90_000);
afterAll(async () => { await db?.close(); vi.useRealTimers(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

const TABLES: [string, string][] = [['the children', 'select id from public.students'], ['the enrolments', 'select student_id from public.enrolments'], ['the families', `select student_id from public.get_coach_families('${academy}')`]];
const may = async (entity: string, eid: string) => { await db.exec('reset role'); return (await col(`select coach_private.fb16_proposer_may('${academy}','${coach}','${entity}','${eid}')`))[0]; };
describe('half past one at night in India, the day after a child’s last day', () => {
  it.each(TABLES)('a coach reads %s of today: not the one who left, and the one who starts today', async (_, q) => { await as(coach); expect(await col(q)).toEqual([tara, starts]); });
  it('the safety note and the family’s number of the child who left are closed', async () => { await as(coach); expect(await col('select student_id from public.student_safety_notes')).toEqual([tara]); expect(await col('select name from public.student_contacts')).toEqual([]); expect(await col(`select public.student_safety_flags('${academy}')`)).toEqual([tara]); });
  it('an assistant’s safety list too', async () => { await as(assistant); expect(await col(`select public.student_safety_flags('${academy}')`)).toEqual([tara]); });
  it('no change can be proposed for the child who left, only for one who is in', async () => { expect([await may('student', gone), await may('guardian_phone', contact), await may('student', starts), await may('student', tara)]).toEqual([false, false, true, true]); });
  it('a voice note is not matched with the child who left', async () => { const r = (await db.query<{ r: { id: string }[] }>(`select public.voice_note_roster('${note}') r`)).rows[0].r.map(k => k.id); expect(r).not.toContain(gone); expect(r).toContain(tara); });
  it('the owner still reads everyone', async () => { await as(owner); expect(await col('select id from public.students')).toEqual([tara, gone, starts]); });
});
describe('other hours and places', () => {
  it('on the last day itself the child is there until midnight', async () => { await db.exec(`update public.enrolments set ends_on='2026-12-24' where student_id='${gone}'`); await as(coach); expect(await col(TABLES[0][1])).toEqual([tara, gone, starts]); });
  it('west of Greenwich the evening of the last day still counts, and tomorrow has not begun', async () => {
    vi.setSystemTime(new Date('2026-12-24T02:00:00Z'));
    try { await db.exec(`rollback; begin; update public.academies set timezone='America/New_York' where id='${academy}'`); await as(coach); expect(await col(TABLES[0][1])).toEqual([tara, gone]); expect(await col(TABLES[1][1])).toEqual([tara, gone]); } finally { vi.setSystemTime(new Date('2026-12-23T20:00:00Z')); }
  });
  it.skipIf(RED)('the helper answers no visitor, and nobody is shown for an unknown academy', async () => {
    await as(coach); expect(await col(`select coach_private.academy_today('${id(99)}')`)).toEqual([null]); await db.exec('reset role; set role anon'); await db.exec('savepoint v'); await expect(db.query(`select coach_private.academy_today('${academy}')`)).rejects.toMatchObject({ code: '42501' }); await db.exec('rollback to savepoint v');
  });
  it.skipIf(RED)('none of the five uses the server’s day any more', async () => {
    expect(await col(`select proname from pg_proc where proname in ('staff_coach_sees_student','student_safety_flags','fb16_proposer_may','voice_note_roster') and prosrc ~* 'current_date'`)).toEqual([]);
    expect(await col(`select polname from pg_policy where pg_get_expr(polqual, polrelid) ~* 'current_date'`)).toEqual([]);
  });
});
