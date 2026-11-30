// Validates supabase/candidates/202611290050_security_hardening.sql (security review M1, M2, M3, L2) on a DISPOSABLE
// in-memory database only. Nothing here is applied to a hosted project.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, parent, stranger, otherCoach] = [1, 2, 3, 4].map(id);
const [academy, otherAcademy, student, endedStudent, archivedStudent, batch, family, child, family2, child2, family3, child3] = [11, 12, 21, 22, 23, 31, 51, 52, 53, 54, 55, 56].map(id);
const [session, endedSession] = [41, 42].map(id);
const parent2 = id(5), parent3 = id(6);
let db: PGlite;
const as = (user: string) => db.exec(`reset role; set request.jwt.claim.sub = '${user}'; set role authenticated;`);
async function ok(sql: string) { try { await db.query(sql); return true; } catch { return false; } }
const rows = async (sql: string) => (await db.query(sql)).rows as Record<string, unknown>[];
const key = 'B'.repeat(87), authKey = 'a'.repeat(22);
const save = (url: string, p256 = key, a = authKey) => ok(`select public.save_push_subscription('${url}','${p256}','${a}')`);

async function link(f: string, c: string, p: string, st: string, email: string) {
  await db.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fictional Family')`, [f, p]);
  await db.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Fictional Kid')`, [c, f]);
  await db.exec('set session_replication_role = replica');
  await db.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ($1,$2,$3,$4,$5,$6,now(),$7,$8)`, [academy, st, f, c, p, email, coach, id(900 + Math.floor(Math.random() * 90))]);
  await db.exec('set session_replication_role = origin');
}

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/migrations/202611270023_parent_quick_signals.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202611270026_class_announcements.sql', 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202611280030_web_push.sql', 'utf8'));
  for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290034_teaching_path', '202611290040_coach_page', '202611290050_security_hardening']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [parent, 'p'], [stranger, 's'], [otherCoach, 'o'], [parent2, 'p2'], [parent3, 'p3']]) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional B')`, [academy, coach, otherAcademy, otherCoach]);
  await db.query(`insert into public.students(id,academy_id,name,archived_at) values ($1,$4,'Fictional Child',null),($2,$4,'Fictional Ended',null),($3,$4,'Fictional Archived',now())`, [student, endedStudent, archivedStudent, academy]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch')`, [batch, academy]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on,ends_on) values ($1,$2,$3,current_date-30,null),($1,$4,$3,current_date-60,current_date-10),($1,$5,$3,current_date-30,null)`, [academy, student, batch, endedStudent, archivedStudent]);
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ($1,$2,$3,now(),now()+interval '1 hour'),($4,$2,$3,(date_trunc('day',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'),(date_trunc('day',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata')+(now()-(date_trunc('day',now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata'))/2)`, [session, academy, batch, endedSession]);
  await link(family, child, parent, student, 'p@example.test');
  await link(family2, child2, parent2, endedStudent, 'p2@example.test');
  await link(family3, child3, parent3, archivedStudent, 'p3@example.test');
});

const sig = (who: string, sess: string, st: string, kind = 'running_late') => ok(`select public.send_parent_signal('${sess}','${st}','${kind}')`);

describe('security hardening candidate', () => {
  it('M1 an enrolled, approved parent can still signal and see today', async () => {
    await as(parent);
    expect(await sig(parent, session, student)).toBe(true);
    // today's list holds both of today's classes (one already ended); the signal is attached to the open one
    expect((await rows('select * from public.get_parent_today_signals()')).length).toBe(2);
  });
  it('M1 a child whose enrolment ended cannot signal or see classes', async () => {
    await as(parent2);
    expect(await sig(parent2, session, endedStudent)).toBe(false);
    expect((await rows('select * from public.get_parent_today_signals()')).length).toBe(0);
  });
  it('M1 an archived student cannot signal or see classes', async () => {
    await as(parent3);
    expect(await sig(parent3, session, archivedStudent)).toBe(false);
    expect((await rows('select * from public.get_parent_today_signals()')).length).toBe(0);
  });
  it('M1 a parent whose verified email no longer matches the link loses access', async () => {
    await db.exec(`reset role; update auth.users set email='changed@example.test' where id='${parent}'`);
    await as(parent);
    expect(await sig(parent, session, student, 'dropped_off')).toBe(false);
    expect((await rows('select * from public.get_parent_today_signals()')).length).toBe(0);
    await db.exec(`reset role; update auth.users set email='p@example.test' where id='${parent}'`);
  });
  it('L2 an unknown signal kind is refused by the function, and no signal after the class ended', async () => {
    await as(parent);
    expect(await sig(parent, session, student, 'hacked')).toBe(false);
    expect(await sig(parent, endedSession, student)).toBe(false);
  });
  it('M1 announcements: not before the child joined, not after enrolment ended, not archived-student', async () => {
    await as(coach);
    expect(await ok(`select public.post_batch_announcement('${batch}','Fictional: bring clay')`)).toBe(true);
    await db.exec(`reset role; update public.batch_announcements set created_at = now() - interval '1 day'`);
    await db.exec(`reset role; insert into public.batch_announcements(academy_id,batch_id,body,created_by,created_at) values ('${academy}','${batch}','Fictional: old news',  '${coach}', now() - interval '40 days')`);
    await as(parent); expect((await rows('select * from public.get_parent_announcements()')).length).toBe(1);
    await as(parent2); expect((await rows('select * from public.get_parent_announcements()')).length).toBe(0);
    await as(parent3); expect((await rows('select * from public.get_parent_announcements()')).length).toBe(0);
  });
  it('M1 push targets exclude ended enrolments and archived students', async () => {
    await as(parent); expect(await save('https://fcm.googleapis.com/fcm/send/' + 'a'.repeat(30))).toBe(true);
    await as(parent2); expect(await save('https://fcm.googleapis.com/fcm/send/' + 'b'.repeat(30))).toBe(true);
    await as(parent3); expect(await save('https://fcm.googleapis.com/fcm/send/' + 'c'.repeat(30))).toBe(true);
    await db.exec('reset role; set role service_role');
    const t = (await rows(`select endpoint from public.push_targets('${batch}')`)).map(r => String(r.endpoint));
    expect(t).toEqual(['https://fcm.googleapis.com/fcm/send/' + 'a'.repeat(30)]);
  });
  it('M2b a long real-world Edge endpoint (path up to 700 characters) is accepted', async () => {
    await as(stranger); expect(await save('https://wns2-par02p.notify.windows.com/w/?token=' + 'x'.repeat(400))).toBe(true);
  });
  it('M2c endpoint path boundary: exactly 700 characters accepted, 701 refused', async () => {
    const base = 'https://wns2-par02p.notify.windows.com/w/?token=';
    await as(stranger);
    expect(await save(base + 'x'.repeat(700 - base.length))).toBe(true);
    expect(await save(base + 'x'.repeat(701 - base.length))).toBe(false);
  });
  it('M2 only the named push services are accepted', async () => {
    await as(stranger);
    for (const bad of ['https://storage.googleapis.com/attacker-bucket/' + 'x'.repeat(20), 'https://fcm.googleapis.com.evil.test/x/' + 'x'.repeat(20), 'https://evil.push.apple.com/x/' + 'x'.repeat(20), 'http://fcm.googleapis.com/fcm/' + 'x'.repeat(20), 'https://169.254.169.254/latest/' + 'x'.repeat(20), 'https://fcm.googleapis.com/' + 'x'.repeat(900)])
      expect(await save(bad)).toBe(false);
    for (const good of ['https://updates.push.services.mozilla.com/wpush/v2/' + 'x'.repeat(20), 'https://web.push.apple.com/' + 'x'.repeat(20), 'https://wns2-par02p.notify.windows.com/w/?token=' + 'x'.repeat(20)])
      expect(await save(good)).toBe(true);
  });
  it('M2 malformed keys are refused', async () => {
    await as(stranger);
    expect(await save('https://fcm.googleapis.com/fcm/send/' + 'd'.repeat(30), 'short', authKey)).toBe(false);
    expect(await save('https://fcm.googleapis.com/fcm/send/' + 'd'.repeat(30), key, 'bad key!')).toBe(false);
  });
  it('L1 another account cannot take over a registered endpoint, and devices are capped', async () => {
    const ep = 'https://fcm.googleapis.com/fcm/send/' + 'a'.repeat(30);
    await as(stranger); expect(await save(ep)).toBe(false);
    await db.exec('reset role');
    expect((await rows(`select user_id from public.push_subscriptions where endpoint='${ep}'`))[0].user_id).toBe(parent);
    await as(otherCoach);
    let accepted = 0;
    for (let i = 0; i < 12; i++) if (await save(`https://fcm.googleapis.com/fcm/send/cap${String(i).padStart(2, '0')}${'z'.repeat(24)}`)) accepted++;
    expect(accepted).toBe(10);
  });
  it('M3 announcements and pushes are rate limited per batch and logged for the owner only', async () => {
    await db.exec('reset role; delete from public.broadcast_log');
    await as(coach);
    let posted = 0;
    for (let i = 0; i < 12; i++) if (await ok(`select public.post_batch_announcement('${batch}','Fictional note ${i}')`)) posted++;
    expect(posted).toBe(10);
    expect(await ok(`select public.claim_push_broadcast('${batch}')`)).toBe(true);
    expect((await rows('select * from public.broadcast_log')).length).toBe(11);
    await as(otherCoach);
    expect(await ok(`select public.claim_push_broadcast('${batch}')`)).toBe(false);
    expect((await rows('select * from public.broadcast_log')).length).toBe(0);
    await as(parent);
    expect(await ok(`select public.claim_push_broadcast('${batch}')`)).toBe(false);
    expect(await ok('select * from public.broadcast_log')).toBe(true);
    expect((await rows('select * from public.broadcast_log')).length).toBe(0);
  });
  it('M3 anonymous callers cannot claim a broadcast', async () => {
    await db.exec('reset role; set role anon');
    expect(await ok(`select public.claim_push_broadcast('${batch}')`)).toBe(false);
  });
});

// Second review (Part B): teaching path parent rule and coach page contact screening.
describe('security hardening candidate: teaching path and coach page', () => {
  let db2: PGlite;
  const as2 = (u: string | null) => db2.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : 'reset request.jwt.claim.sub; set role anon;'}`);
  const run = async (sql: string) => { try { return (await db2.query(sql)).rows as Record<string, unknown>[]; } catch { return null; } };
  beforeAll(async () => {
    db2 = await supabaseDatabase();
    await db2.exec(readFileSync('supabase/migrations/202611270023_parent_quick_signals.sql', 'utf8'));
    for (const f of ['202611270026_class_announcements', '202611280030_web_push']) await db2.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
    for (const f of ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290034_teaching_path', '202611290040_coach_page']) await db2.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
    await db2.exec(readFileSync('supabase/candidates/202611290050_security_hardening.sql', 'utf8'));
  });
  it('B-M2 the coach page contact screen covers every field, other digits and separators and link words', async () => {
    await db2.exec('reset role');
    await db2.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,'c@example.test',now())`, [coach]);
    await db2.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [coach]);
    const vals = (over: string[]) => over.map(v => `'${v}'`).join(',');
    const base = ['Clay modelling', 'Weekend clay classes for children.', '4 to 7', 'Fictional Area', 'Fictional 1500 per month'];
    const probe = async (i: number, v: string) => { const a = [...base]; a[i] = v; return db2.query(`select 1 where (${a.map(x => `'${x.replace(/'/g, "''")}'`).join(` || ' ' || `)}) is not null`).then(() => a); };
    let lastErr = '';
    const check = async (a: string[]) => { try { await db2.query(`insert into public.coach_pages(user_id,activity,about,age_group,area,price_note) values ($1,$2,$3,$4,$5,$6) on conflict (user_id) do update set activity=excluded.activity, about=excluded.about, age_group=excluded.age_group, area=excluded.area, price_note=excluded.price_note`, [coach, ...a]); return true; } catch (e) { lastErr = String((e as Error).message); return false; } };
    expect(await check(base), lastErr).toBe(true);
    for (const [i, v] of [[2, 'Ages 10 - 15 years'], [4, 'Rs 1000 - 1500 per month'], [1, 'Classes 4.30 - 6.30 pm on Saturdays'], [1, 'Term starts 2026-12-01 for young children']] as const) {
      const a = [...base]; a[i] = v; expect(await check(a), `honest ${i}:${v}`).toBe(true);
    }
    for (const [i, v] of [[3, 'bob@gmail.com'], [2, 'ages 5 to 8 mail me@x'], [3, 'call ९८७६५४३२१०'], [1, 'ring 98765.43210 after class'], [1, 'ping wa.me/919876543210'], [4, 'see www.myclay.in'], [3, 'my insta handle instagram'], [1, 'Call 98765/43210'], [2, '٠٩٨٧٦٥٤٣٢١']] as [number, string][]) {
      const a = [...base]; a[i] = v; expect(await check(a), `${i}:${v}`).toBe(false);
    }
    void vals; void probe;
  });
  it('B-M1 the teaching path reaches only approved, current, verified-email parents of enrolled children', async () => {
    await db2.exec('reset role');
    for (const [u, e] of [[parent, 'p'], [stranger, 's']]) await db2.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now()) on conflict do nothing`, [u, `${e}@example.test`]);
    await db2.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A')`, [academy, coach]);
    await db2.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Child')`, [student, academy]);
    await db2.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Batch')`, [batch, academy]);
    await db2.query(`insert into public.enrolments(academy_id,student_id,batch_id) values ($1,$2,$3)`, [academy, student, batch]);
    await db2.query(`insert into public.parent_families(id,owner_id,parent_name,name) values ($1,$2,'Fictional Parent','Fictional Family')`, [family, parent]);
    await db2.query(`insert into public.family_children(id,family_id,name) values ($1,$2,'Fictional Kid')`, [child, family]);
    await db2.exec('set session_replication_role = replica');
    await db2.query(`insert into public.parent_coach_links(academy_id,student_id,family_id,child_id,parent_user_id,guardian_email,coach_approved_at,coach_approved_by,approval_request_id) values ($1,$2,$3,$4,$5,'p@example.test',now(),$6,$7)`, [academy, student, family, child, parent, coach, id(901)]);
    await db2.exec('set session_replication_role = origin');
    await as2(coach);
    expect(await run(`select public.publish_teaching_path('${batch}', '[{"name":"Fictional first month","when":"Month 1","acts":["pinch"],"signs":["shapes"]}]'::jsonb)`)).not.toBeNull();
    await as2(parent); expect((await run('select * from public.get_parent_teaching_paths()'))?.length).toBe(1);
    await as2(stranger); expect((await run('select * from public.get_parent_teaching_paths()'))?.length).toBe(0);
    await db2.exec(`reset role; update auth.users set email='moved@example.test' where id='${parent}'`);
    await as2(parent); expect((await run('select * from public.get_parent_teaching_paths()'))?.length).toBe(0);
    await db2.exec(`reset role; update auth.users set email='p@example.test' where id='${parent}'`);
    await db2.exec(`reset role; update public.students set archived_at = now() where id='${student}'`);
    await as2(parent); expect((await run('select * from public.get_parent_teaching_paths()'))?.length).toBe(0);
  });
});
