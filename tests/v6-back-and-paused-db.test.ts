// A child who left a class can come back, and a paused child's family gets no class messages while it is paused: supabase/candidates/202612231980_v6_back_and_paused.sql on a DISPOSABLE in-memory database. Fictional names only.
// BACK_RED=1 runs it without the file, to show what the database answers today.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
import { l5Candidates } from './v4plus/coachpage-candidates';

const RED = process.env.BACK_RED === '1';
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, parent, stranger, academy, batch, other, mira, kabir, family, child, enrol] = [1, 2, 3, 11, 31, 32, 21, 22, 51, 52, 71].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string | null) => db.exec(u ? `reset role; set request.jwt.claim.sub='${u}'; set role authenticated;` : `reset role; reset request.jwt.claim.sub; set role anon;`);
const rows = async (q: string) => (await db.query<Record<string, unknown>>(q)).rows;
const one = async (q: string) => Object.values((await rows(q))[0])[0];
const admin = async (q: string) => { await db.exec('reset role'); await db.exec(q); };
const TODAY = `(now() at time zone 'Asia/Kolkata')::date`;
const add = (kids = [mira], b = batch) => one(`select public.add_batch_students('${academy}','${b}',array['${kids.join("','")}']::uuid[])`);
const code = async (go: () => Promise<unknown>) => { await db.exec('savepoint v'); try { await go(); return ''; } catch (e) { return String((e as { code?: string }).code); } finally { await db.exec('rollback to savepoint v'); } };
const pausedOn = async (day: string) => { await db.exec('reset role'); return one(`select coach_private.enrolment_paused_on('${enrol}', ${day})`); };
const messages = async () => { await as(parent); return (await rows('select body from public.get_parent_announcements() order by body')).map(r => r.body); };
const pushed = async () => { await db.exec('reset role'); return (await rows(`select endpoint from public.push_targets('${batch}')`)).length; };
beforeAll(async () => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-23T06:30:00Z')); // noon in India: no test crosses midnight
  db = await supabaseDatabase();
  for (const f of ['20261117090944_parent_attendance_read', '202611270023_parent_quick_signals', '202612051610_observation_other_child_guard']) await db.exec(readFileSync(`supabase/migrations/${f}.sql`, 'utf8'));
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push', '202611290034_coach_plus_p5', '202611290034_teaching_path', '202611290040_coach_page', '202611290050_security_hardening',
    '202611290060_page_text_screening', '202611290061_page_text_screening_2', '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300073_followups', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010071_fee_invoice_disputes', '202612020010_enrolment_pause_resume', '202612051400_money_v5']) await db.exec(cand(f));
  for (const f of ['202612051200_families_held_left', '202612051202_left_ends_access_now']) await db.exec(readFileSync(`supabase/migrations/${f}.sql`, 'utf8'));
  for (const f of ['202612061000_child_cards', ...l5Candidates().filter(f => !f.startsWith('202612141827_')), '202612231930_v6_child_names', '202612231960_v6_class_names_for_families', ...(RED ? [] : ['202612231980_v6_back_and_paused', '202612231980_v6_back_and_paused'])]) await db.exec(cand(f)); // the last twice: re-runnable
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [parent, 'p'], [stranger, 's']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.exec(`insert into public.academies(id,owner_id,name) values ('${academy}','${owner}','Fictional Art House');
    insert into public.students(id,academy_id,name) values ('${mira}','${academy}','Mira'),('${kabir}','${academy}','Kabir');
    insert into public.batches(id,academy_id,name) values ('${batch}','${academy}','Beginners'),('${other}','${academy}','Painters');
    insert into public.enrolments(id,academy_id,student_id,batch_id,starts_on) values ('${enrol}','${academy}','${mira}','${batch}','2020-01-01');
    insert into public.parent_families(id,owner_id,parent_name,name) values ('${family}','${parent}','Fictional Parent','Fam'); insert into public.family_children(id,family_id,name) values ('${child}','${family}','Mira');
    insert into public.push_subscriptions(user_id,endpoint,p256dh,auth) values ('${parent}','https://fcm.googleapis.com/fictional','${'k'.repeat(87)}','${'a'.repeat(22)}');
    set session_replication_role = replica;
    insert into public.parent_connection_requests(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,status,link_id,invite_id,parent_name,child_name) values ('${id(91)}','${academy}','${mira}','${family}','${child}','${parent}','p@example.test','approved','${id(81)}','${id(92)}','Fictional Parent','Mira');
    insert into public.parent_coach_links(id,academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ('${id(81)}','${academy}','${mira}','${family}','${child}','${parent}','p@example.test',now(),'${owner}','${id(91)}');
    insert into public.batch_announcements(academy_id,batch_id,body,created_by,created_at) values ('${academy}','${batch}','Before',  '${owner}', now()-interval '3 days'),('${academy}','${batch}','Now','${owner}',now());
    set session_replication_role = origin;`);
}, 90_000);
afterAll(async () => { await db?.close(); vi.useRealTimers(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
const left = (days: number) => admin(`update public.enrolments set ends_on=${TODAY}-${days} where id='${enrol}'`);

describe('a child who left comes back', () => {
  it('is in the class again from today, on the same record; the days away stay away', async () => {
    await left(10); await as(owner); expect(await add()).toBe(1);
    expect(await rows(`select id, ends_on from public.enrolments where student_id='${mira}'`)).toEqual([{ id: enrol, ends_on: null }]);
    expect([await pausedOn(`${TODAY}-10`), await pausedOn(`${TODAY}-9`), await pausedOn(`${TODAY}-1`), await pausedOn(TODAY)]).toEqual([false, true, true, false]);
  });
  it('left yesterday: no day away, nothing extra kept', async () => { await left(1); await as(owner); expect(await add()).toBe(1); await db.exec('reset role'); expect(await rows('select 1 from public.enrolment_pauses')).toEqual([]); });
  it('was paused without an end when they left: back means back, not paused', async () => {
    await admin(`insert into public.enrolment_pauses(academy_id,enrolment_id,paused_from) values ('${academy}','${enrol}',${TODAY}-30)`); await left(10);
    await as(owner); await add(); expect(await pausedOn(TODAY)).toBe(false); expect(await pausedOn(`${TODAY}+40`)).toBe(false); expect(await pausedOn(`${TODAY}-20`)).toBe(true);
  });
  it('the family’s old access does not come back by itself (A8)', async () => { await left(10); await as(owner); await add(); expect(await messages()).toEqual([]); await db.exec('reset role'); expect(await one(`select active from public.parent_coach_links where student_id='${mira}'`)).toBe(false); });
  it('connected again, the family reads the messages from today and from before the last day, not those of the days away', async () => {
    await admin(`update public.batch_announcements set created_at = now() - interval '6 days' where body='Before'`); await left(5); await admin(`insert into public.batch_announcements(academy_id,batch_id,body,created_by,created_at) values ('${academy}','${batch}','While away','${owner}',now()-interval '2 days')`);
    await as(owner); await add(); await admin(`set session_replication_role = replica; update public.parent_coach_links set active=true, ended_reason=null, ended_at=null; set session_replication_role = origin`);
    expect(await messages()).toEqual(['Before', 'Now']);
  });
  it('a child who is still in, or leaves later, is not changed', async () => {
    await as(owner); expect(await add()).toBe(0); await admin(`update public.enrolments set ends_on=${TODAY}+5 where id='${enrol}'`); await as(owner); expect(await code(() => add())).toBe('22023');
    expect(await one(`select ends_on = ${TODAY}+5 from public.enrolments where id='${enrol}'`)).toBe(true);
  });
  it('together with a new child, and into another class as before', async () => { await left(10); await as(owner); expect(await add([mira, kabir])).toBe(2); expect(await add([mira], other)).toBe(1); });
  it('only for the owner; an archived child or class is refused', async () => {
    await left(10); for (const u of [stranger, parent, null]) { await as(u); expect(await code(() => add())).toBe('42501'); }
    await admin(`update public.students set archived_at=now() where id='${mira}'`); await as(owner); expect(await code(() => add())).toBe('22023');
    await admin(`update public.students set archived_at=null where id='${mira}'; update public.batches set archived_at=now() where id='${batch}'`); await as(owner); expect(await code(() => add())).toBe('42501');
  });
});
describe('while a child is paused', () => {
  const pause = (from: string, until: string) => admin(`insert into public.enrolment_pauses(academy_id,enrolment_id,paused_from,paused_until) values ('${academy}','${enrol}',${from},${until})`);
  it('without a pause the family reads both and is alerted', async () => { expect(await messages()).toEqual(['Before', 'Now']); expect(await pushed()).toBe(1); });
  it('the family gets no new class message and no alert; what came before the pause stays', async () => { await pause(TODAY, 'null'); expect(await messages()).toEqual(['Before']); expect(await pushed()).toBe(0); });
  it('back from the pause, the messages of those days are there', async () => { await pause(`${TODAY}-4`, `${TODAY}-1`); expect(await messages()).toEqual(['Before', 'Now']); expect(await pushed()).toBe(1); });
  it('a pause that starts later, or was cancelled, changes nothing', async () => { await pause(`${TODAY}+1`, 'null'); await admin(`insert into public.enrolment_pauses(academy_id,enrolment_id,paused_from,cancelled_at) values ('${academy}','${enrol}',${TODAY}-9,now())`); expect(await messages()).toEqual(['Before', 'Now']); expect(await pushed()).toBe(1); });
  it('paused in one class only: the other class still reaches the family', async () => {
    await admin(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ('${academy}','${mira}','${other}','2020-01-01'); insert into public.batch_announcements(academy_id,batch_id,body,created_by) values ('${academy}','${other}','Painting','${owner}')`);
    await pause(TODAY, 'null'); expect(await messages()).toEqual(['Before', 'Painting']);
  });
  it('nobody but the server may ask who is alerted', async () => { for (const u of [owner, parent, null]) { await as(u); expect(await code(() => rows(`select * from public.push_targets('${batch}')`))).toBe('42501'); } });
});
