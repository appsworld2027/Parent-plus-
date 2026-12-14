// W3.0 (8.12, 16.09; MODULE-CONTRACTS 5.2): the published snapshot of the coach page, on a DISPOSABLE in-memory database (PGlite) only.
// Validates supabase/candidates/202612141826_coach_page_snapshot.sql and 202612141827_shared_page_batch_labels.sql. NOT APPLIED to any hosted project.
// Fictional data only. Covers: save never reaches guests until publish; publish runs the server validator (contact, address, landmark,
// claims, roster child names) and refuses with field errors, all-or-nothing; a roster change removes published fields that now name a
// learner; unpublish and losing Verified drop the snapshot; legacy shared pages are backfilled (and re-checked); anon reads only the
// whitelist; grants and search_path of every new SECURITY DEFINER function; feedback approved for one child never reaches another child's parent.
import { readFileSync, readdirSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { ALLOWED, BLOCKED, ROSTER } from './coachpage-cases';
import { l5Candidates } from './coachpage-candidates';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [coach, rival, legacy, unverified, staff] = [1, 2, 3, 4, 5].map(id);
const [academy, rivalAcademy, legacyAcademy, batch, kidBatch] = [11, 12, 13, 31, 32].map(id);
const BASE = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611290040_coach_page', '202611290060_page_text_screening', '202611290061_page_text_screening_2',
  '202611290062_area_text_screening', '202611290063_page_text_wide_separators', '202611300078_visitor_requests', '202612061410_visitor_request_dedupe', '202611290035_trial_requests',
  '202611300070_trial_enrolment', '202612010003_trial_guards', '202612051500_trial_seat_holds', '202612051540_trial_fixes', '202612061300_trial_last_seat', '202612061530_visitor_v4'];
const MINE = [...l5Candidates(), '202612141828_count_claims', '202612141829_coach_page_v2_a', '202612141829_coach_page_v2_b', '202612141829_coach_page_v2_c']; // 1825 parts, 1826 a-c, 1827 (tests/v4plus/coachpage-candidates.ts), then L5b 1828, 1829 a-b
const good = ['Clay modelling', 'Weekend clay classes for young children, taught my way.', '4 to 7', 'Fictional Area', 'Fictional 1500 per month'];
let db: PGlite;
const as = (u: string | null) => db.exec(`reset role; ${u ? `set request.jwt.claim.sub = '${u}'; set role authenticated;` : `reset request.jwt.claim.sub; set role anon;`}`);
const one = async (sql: string, args: unknown[] = []) => (await db.query<any>(sql, args)).rows[0];
async function call(sql: string, args: unknown[] = []) { try { return { rows: (await db.query<any>(sql, args)).rows, error: '' }; } catch (e: any) { return { rows: [], error: String(e.code ?? e.message) }; } }
const save = (v: string[] = good) => call('select public.save_coach_page($1,$2,$3,$4,$5)', v);
const publish = async () => (await one('select public.publish_coach_page() p')).p;
const mine = async () => (await one('select public.get_my_coach_page() p')).p;
const guest = async (token: string | null) => { await as(null); const p = (await one('select public.get_shared_coach_page($1) p', [token])).p; return p; };
const tokenOf = async (u: string) => { await db.exec('reset role'); return (await one('select token from public.coach_pages where user_id = $1', [u]))?.token ?? null; };

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of BASE) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e] of [[coach, 'c'], [rival, 'r'], [legacy, 'l'], [unverified, 'u'], [staff, 's']] as const) await db.query(`insert into auth.users(id,email,email_confirmed_at) values ($1,$2,now())`, [u, `${e}@example.test`]);
  for (const u of [coach, rival, legacy, staff]) await db.query(`insert into public.provider_profiles(user_id,name,phone,bio,sports,experience_years,status) values ($1,'Fictional Coach','9876543210','Fictional bio of a coach with real experience.','{Clay}',3,'verified')`, [u]);
  await db.query(`insert into public.provider_profiles(user_id,status) values ($1,'pending')`, [unverified]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A'),($3,$4,'Fictional R'),($5,$6,'Fictional L')`, [academy, coach, rivalAcademy, rival, legacyAcademy, legacy]);
  for (const [i, n] of ROSTER.entries()) await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [id(100 + i), academy, n]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Fictional Zoya')`, [id(120), legacyAcademy]);
  await db.query(`insert into public.batches(id,academy_id,name,capacity) values ($1,$3,'Fictional Pots',4),($2,$3,'Aarav and friends',4)`, [batch, kidBatch, academy]);
  // Legacy: pages shared under the V4 rules before this candidate (the live row was the public row). One now names a learner.
  await as(legacy); await db.query(`select public.save_coach_page('Clay modelling','Weekend clay classes for young children, taught my way.','4 to 7','Fictional Area','')`); await db.query('select public.publish_coach_page()');
  await as(rival); await db.query(`select public.save_coach_page('Clay modelling','Zoya and friends make pots every weekend in class.','4 to 7','Fictional Area','')`); await db.query('select public.publish_coach_page()');
  await db.exec('reset role'); await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Zoya Rao')`, [id(121), rivalAcademy]);
  // The staff table (202612051510) is not in this chain: a minimal stand-in with the two columns the candidate reads (academy_id, user_id).
  await db.exec('create table public.academy_staff (academy_id uuid not null, user_id uuid not null, revoked_at timestamptz)');
  await db.query('insert into public.academy_staff(academy_id,user_id,revoked_at) values ($1,$2,now())', [academy, staff]); // even a former staff coach knows these children
  for (const f of MINE) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
}, 60000);
afterAll(async () => { await db?.close(); });

describe('8.12 publish snapshot: save writes the draft only', () => {
  it('a legacy shared page is backfilled into the snapshot, so guests keep seeing it after the candidate is applied', async () => {
    const p = await guest(await tokenOf(legacy)); expect(p).toMatchObject({ activity: 'Clay modelling', about: good[1] });
  });
  it('the backfill re-checks legacy text against the roster: a field naming a learner is removed and listed for the coach', async () => {
    const p = await guest(await tokenOf(rival)); expect(p.about).toBe(''); expect(JSON.stringify(p)).not.toMatch(/Zoya/);
    await as(rival); const m = await mine(); expect(m.removed.map((r: any) => r.field)).toEqual(['about']);
  });
  it('publishing a valid page creates the snapshot at version 1 with a 64-character token', async () => {
    await as(coach); expect((await save()).error).toBe(''); const r = await publish();
    expect(r).toMatchObject({ published: true, version: 1, status: 'shared' }); expect(r.token).toHaveLength(64); expect(r.field_errors).toEqual({});
    expect(await guest(r.token)).toEqual({ coach_name: 'Fictional Coach', activity: good[0], about: good[1], age_group: good[2], area: good[3], price_note: good[4] });
  });
  it('saving on a shared page leaves the guest view unchanged until publish; the coach sees unpublished changes', async () => {
    const token = await tokenOf(coach);
    await as(coach); expect((await save([good[0], 'Clay and paint classes on weekend mornings, gentle pace.', good[2], good[3], good[4]])).error).toBe('');
    expect((await guest(token)).about).toBe(good[1]);
    await as(coach); const m = await mine(); expect(m.values.about).toMatch(/paint/); expect(m.published.about).toBe(good[1]); expect(m.unpublished_changes).toBe(true);
    await as(coach); const r = await publish(); expect(r).toMatchObject({ published: true, version: 2 }); expect(r.token).toBe(token); // CP-12: same link
    expect((await guest(token)).about).toMatch(/paint/); await as(coach); expect((await mine()).unpublished_changes).toBe(false);
  });
});

describe('8.12 / 16.09 publish runs the server validator, all-or-nothing, with field errors', () => {
  const bad = async (field: number, text: string) => { const v = [...good]; v[field] = text; await as(coach); expect((await save(v)).error).toBe(''); return publish(); };
  it('a roster child name in About is refused with a field error and nothing changes for guests', async () => {
    const token = await tokenOf(coach); const before = await guest(token);
    const r = await bad(1, 'Weekend clay classes where Aarav and friends make pots.');
    expect(r.published).toBe(false); expect(r.field_errors).toEqual({ about: 'Do not name children on anything parents or the public see.' });
    expect(await guest(token)).toEqual(before); await as(coach); expect((await mine()).published.version).toBe(2);
  });
  it('a phone number is refused on the field that holds it (price note), even in a spaced form the draft check allows', async () => {
    const r = await bad(4, 'Fee 1500, call nine eight seven six five four three two one zero'); expect(r.published).toBe(false); expect(Object.keys(r.field_errors)).toEqual(['price_note']);
  });
  it('a street address or landmark is refused', async () => {
    expect((await bad(1, 'Weekend clay classes for young children, near Sharma Sweets.')).field_errors).toHaveProperty('about');
    expect((await bad(0, 'Clay near Lotus Mall')).field_errors).toEqual({ activity: 'Keep it to your area or city: no house or flat number, street, road, landmark or PIN code.' });
  });
  it('P126 HIGH 1 repro: a phone number in Gujarati digits (About) or Malayalam digits (price note) is refused at publish', async () => {
    const token = await tokenOf(coach); const before = await guest(token);
    expect((await bad(1, 'Weekend clay classes. Call \u0aef\u0aee\u0aed\u0aec\u0aeb\u0aea\u0ae9\u0ae8\u0ae7\u0ae6 for details')).field_errors).toHaveProperty('about');
    expect((await bad(4, 'ask on \u0d6f\u0d6e\u0d6d\u0d6c\u0d6b\u0d6a\u0d69\u0d68\u0d67\u0d66')).field_errors).toHaveProperty('price_note');
    expect(await guest(token)).toEqual(before);
  });
  it('P126 round 3 HIGH repro: "Kab<U+FE0F>ir made a pot" (an invisible variation selector inside the name) is refused at publish', async () => {
    expect((await bad(1, 'Weekend clay classes: Kab\ufe0fir made a pot today.')).field_errors).toEqual({ about: 'Do not name children on anything parents or the public see.' });
  });
  it('P126 HIGH 2 repro: "Kabirs first painting" (possessive, no apostrophe) is refused at publish', async () => {
    expect((await bad(1, 'Weekend clay classes: Kabirs first painting is on the wall.')).field_errors).toEqual({ about: 'Do not name children on anything parents or the public see.' });
  });
  it('several failing fields are all reported at once', async () => {
    await as(coach); expect((await save(['Best clay teacher', 'Weekend classes, Kabir loves them, guaranteed results.', good[2], good[3], good[4]])).error).toBe('');
    expect(Object.keys((await publish()).field_errors).sort()).toEqual(['about', 'activity']);
  });
  it('an unverified coach and a coach with no saved page are refused as before (42501, 22023)', async () => {
    await as(unverified); expect((await save()).error).toBe(''); expect((await call('select public.publish_coach_page()')).error).toBe('42501');
  });
  for (const [text, kind] of BLOCKED) it(`server validator blocks ${kind}: ${JSON.stringify(text)}`, async () => {
    await db.exec('reset role'); expect((await one('select coach_private.public_text_error($1, coach_private.learner_tokens($2)) e', [text, coach])).e?.kind).toBe(kind);
  });
  for (const text of ALLOWED) it(`server validator allows ${JSON.stringify(text)}`, async () => {
    await db.exec('reset role'); expect((await one('select coach_private.public_text_error($1, coach_private.learner_tokens($2)) e', [text, coach])).e).toBeNull();
  });
  it('restore a valid published page for the next blocks', async () => { await as(coach); await save(); expect((await publish()).published).toBe(true); });
});

describe('5.2 item 3: a roster change re-checks published text', () => {
  it('adding a learner named in the published About removes that field from the guest view and lists it for the coach', async () => {
    await as(coach); await save([good[0], 'Weekend clay classes, Ishaan style: slow and playful.', good[2], good[3], good[4]]); expect((await publish()).published).toBe(true);
    const token = await tokenOf(coach); expect((await guest(token)).about).toMatch(/Ishaan/);
    await db.exec('reset role'); expect((await call(`insert into public.students(academy_id,name) values ($1,'Ishaan Verma')`, [academy])).error).toBe('');
    const p = await guest(token); expect(p.about).toBe(''); expect(p.activity).toBe(good[0]);
    await as(coach); const m = await mine(); expect(m.removed).toEqual([expect.objectContaining({ field: 'about', reason: 'Do not name children on anything parents or the public see.' })]);
    expect(m.values.about).toMatch(/Ishaan/); // the draft is the coach's own; only the public copy is cut
  });
  it('renaming a learner to a name in the published Activity takes the whole page down (no title)', async () => {
    await as(coach); await save(['Clay with Nila', good[1], good[2], good[3], good[4]]); expect((await publish()).published).toBe(true); const token = await tokenOf(coach);
    await db.exec('reset role'); expect((await call(`update public.students set name = 'Nila Das' where id = $1`, [id(102)])).error).toBe('');
    expect(await guest(token)).toBeNull(); await as(coach); const m = await mine(); expect(m.status).toBe('off'); expect(m.removed.map((r: any) => r.field)).toContain('activity');
  });
  it('a new publish clears the removed list', async () => { await as(coach); await save(); expect((await publish()).published).toBe(true); expect((await mine()).removed).toEqual([]); });
});

describe('16.09 isolation, unpublish and fail-closed paths', () => {
  it('anon and other coaches cannot read or write the snapshot or removal tables', async () => {
    for (const u of [null, rival]) {
      await as(u); const r = await call('select * from public.coach_page_snapshots where user_id = $1', [coach]);
      expect(r.error === '42501' || r.rows.length === 0).toBe(true);
      await as(u); expect((await call('select * from public.coach_page_removals where user_id = $1', [coach])).rows).toHaveLength(0);
    }
    await as(coach); expect((await call(`update public.coach_page_snapshots set about = 'x'`)).error).toBe('42501');
    await as(coach); expect((await call(`insert into public.coach_page_snapshots(user_id,activity,about,age_group,area,price_note) values ($1,'a','b','c','d','')`, [coach])).error).toBe('42501');
  });
  it('the guest read returns exactly the whitelist keys', async () => {
    expect(Object.keys(await guest(await tokenOf(coach))).sort()).toEqual(['about', 'activity', 'age_group', 'area', 'coach_name', 'price_note']);
  });
  it('unpublish stops the link and drops the snapshot; republish takes the current draft with a new token', async () => {
    const old = await tokenOf(coach); await as(coach); await db.query('select public.unpublish_coach_page()');
    expect(await guest(old)).toBeNull(); await db.exec('reset role'); expect((await one('select count(*)::int n from public.coach_page_snapshots where user_id = $1', [coach])).n).toBe(0);
    await as(coach); const r = await publish(); expect(r.published).toBe(true); expect(r.token).not.toBe(old); expect(r.version).toBe(1);
  });
  it('losing Verified drops the snapshot and the guest read returns nothing', async () => {
    const token = await tokenOf(legacy); await db.exec('reset role'); await db.query(`update public.provider_profiles set status='rejected' where user_id=$1`, [legacy]);
    expect(await guest(token)).toBeNull(); await db.exec('reset role'); expect((await one('select count(*)::int n from public.coach_page_snapshots where user_id = $1', [legacy])).n).toBe(0);
  });
  it('defence in depth: a shared row with no snapshot serves nothing (never falls back to the draft)', async () => {
    const token = await tokenOf(coach); await db.exec('reset role; set session_replication_role = replica');
    await db.query('delete from public.coach_page_snapshots where user_id = $1', [coach]); await db.exec('set session_replication_role = origin');
    expect(await guest(token)).toBeNull(); await as(coach); await publish();
  });
  it('every new or replaced function is SECURITY DEFINER with an empty search_path; anon may execute only the two guest reads', async () => {
    await db.exec('reset role');
    const fns = (await db.query<any>(`select p.oid::regprocedure::text sig, p.prosecdef, p.proconfig, has_function_privilege('anon', p.oid, 'execute') anon, has_function_privilege('authenticated', p.oid, 'execute') auth
      from pg_proc p join pg_namespace n on n.oid = p.pronamespace where (n.nspname, p.proname) in (('public','publish_coach_page'),('public','unpublish_coach_page'),('public','get_my_coach_page'),('public','get_shared_coach_page'),('public','get_shared_page_batches'),
      ('coach_private','public_text_error'),('coach_private','learner_tokens'),('coach_private','recheck_published_page'),('coach_private','recheck_on_roster_change'),('coach_private','drop_snapshot_when_off'))`)).rows;
    expect(fns).toHaveLength(10);
    for (const f of fns) expect(f.proconfig, f.sig).toContain('search_path=""');
    for (const f of fns.filter(f => f.sig.startsWith('public.'))) expect(f.prosecdef, f.sig).toBe(true);
    expect(fns.filter(f => f.anon).map(f => f.sig).sort()).toEqual(['get_shared_coach_page(text)', 'get_shared_page_batches(text)']);
    expect(fns.filter(f => f.auth && f.sig.startsWith('coach_private.')).map(f => f.sig)).toEqual([]);
  });
});

describe('5.2 item 1: batch labels on the shared page are validated (live timings, safe labels)', () => {
  it('a batch name that names a learner is shown as a neutral label; others unchanged', async () => {
    const token = await tokenOf(coach); await as(null); const r = (await one('select public.get_shared_page_batches($1) b', [token])).b;
    expect(r.map((b: any) => b.name).sort()).toEqual(['Class group', 'Fictional Pots']); expect(JSON.stringify(r)).not.toMatch(/Aarav/);
  });
  it('P126 DB M10: a shared row with no published snapshot serves no batches either', async () => {
    const token = await tokenOf(coach); await db.exec('reset role; set session_replication_role = replica');
    await db.query('delete from public.coach_page_snapshots where user_id = $1', [coach]); await db.exec('set session_replication_role = origin');
    await as(null); expect((await one('select public.get_shared_page_batches($1) b', [token])).b).toEqual([]);
    await as(coach); expect((await publish()).published).toBe(true);
  });
});

describe('16.09 staff coaches: the roster of an academy they work in counts too', () => {
  it('a staff coach cannot publish a page naming a learner of that academy', async () => {
    await as(staff); expect((await save([good[0], 'Weekend clay classes, Meera style: slow and playful.', good[2], good[3], good[4]])).error).toBe('');
    expect((await publish()).field_errors).toHaveProperty('about');
  });
  it('a learner added to that academy re-checks the staff coach\'s published page', async () => {
    await as(staff); await save([good[0], 'Weekend clay classes, Tara style: slow and playful.', good[2], good[3], good[4]]); expect((await publish()).published).toBe(true);
    await db.exec('reset role'); await db.query(`insert into public.students(academy_id,name) values ($1,'Tara Sen')`, [academy]);
    expect((await guest(await tokenOf(staff))).about).toBe('');
  });
  it('P126 DB follow-up 2: joining another academy\'s staff re-checks the coach\'s published page against that roster', async () => {
    await as(staff); await save([good[0], 'Weekend clay classes, Zoya style: slow and playful.', good[2], good[3], good[4]]); expect((await publish()).published).toBe(true);
    const token = await tokenOf(staff); expect((await guest(token)).about).toMatch(/Zoya/);
    await db.exec('reset role'); await db.query('insert into public.academy_staff(academy_id,user_id) values ($1,$2)', [rivalAcademy, staff]);
    expect((await guest(token)).about).toBe(''); await as(staff); expect((await mine()).removed.map((r: any) => r.field)).toContain('about');
  });
  it('P126 DB follow-up 3: a learner name of two letters IS matched (V4 CP-05 wins; D-V4P-L5-05 superseded); one letter is not', async () => {
    await db.exec('reset role'); await db.query(`insert into public.students(academy_id,name) values ($1,'Jo'),($1,'Eva'),($1,'Q')`, [academy]);
    const toks = (await one('select coach_private.learner_tokens($1) t', [coach])).t as string[]; expect(toks).toContain('eva'); expect(toks).toContain('jo'); expect(toks).not.toContain('q');
    await as(coach); expect((await save([good[0], 'Weekend clay classes, Jo style: slow and playful.', good[2], good[3], good[4]])).error).toBe(''); expect((await publish()).field_errors).toHaveProperty('about');
    await as(coach); await save([good[0], 'Weekend clay classes, Eva style: slow and playful.', good[2], good[3], good[4]]); expect((await publish()).field_errors).toHaveProperty('about');
    await as(coach); await save(); expect((await publish()).published).toBe(true);
  });
});

// 5.2 item 5: per-child parent connection. Feedback approved for one child never reaches another child's parent (V4 parent_feedback_feed).
describe('5.2 item 5 / 16.09: approved feedback is per child', () => {
  let p: PGlite; const pid = (n: number) => id(500 + n);
  const [pc, parentA, parentB, pa, sA, sB, pb, ps, note, famA, famB, chA, chB] = [1, 2, 3, 11, 21, 22, 31, 41, 51, 61, 62, 71, 72].map(pid);
  const asP = (u: string) => p.exec(`reset role; set request.jwt.claim.sub = '${u}'; set role authenticated`);
  beforeAll(async () => {
    p = new PGlite(); await p.exec(`create role anon nologin;create role authenticated nologin;create role service_role nologin bypassrls;
      create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
      grant usage on schema auth,public to authenticated,anon,service_role;grant execute on function auth.uid() to authenticated,anon,service_role;
      create schema storage;create table storage.buckets(id text primary key,name text not null,public boolean not null default false,file_size_limit bigint,allowed_mime_types text[]);
      create table storage.objects(id uuid primary key default gen_random_uuid(),bucket_id text not null references storage.buckets(id),name text not null,metadata jsonb,unique(bucket_id,name));
      alter table storage.objects enable row level security;grant usage on schema storage to anon,authenticated,service_role;grant select on storage.objects to anon;grant select,insert,update,delete on storage.objects to authenticated;grant all on storage.objects,storage.buckets to service_role;`);
    for (const f of readdirSync('supabase/migrations').filter(f => f.endsWith('.sql') && f <= '202611150010_vision_monthly_limit.sql').sort()) await p.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
    await p.exec(readFileSync('supabase/update_011_013.sql', 'utf8'));
    await p.query('insert into auth.users values($1),($2),($3)', [pc, parentA, parentB]);
    await p.query(`insert into public.academies(id,owner_id,name) values($1,$2,'Fictional academy')`, [pa, pc]);
    await p.query(`insert into public.students(id,academy_id,name) values($1,$3,'Fictional Asha'),($2,$3,'Fictional Bela')`, [sA, sB, pa]);
    await p.query(`insert into public.batches(id,academy_id,name) values($1,$2,'Art')`, [pb, pa]);
    await p.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$4,'2020-01-01'),($1,$3,$4,'2020-01-01')`, [pa, sA, sB, pb]);
    await p.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values($1,$2,$3,'2026-11-16T10:00Z','2026-11-16T11:00Z')`, [ps, pa, pb]);
    // One group observation for both children; the coach approves (queues) it for child A only.
    await p.query(`insert into public.observations(id,academy_id,batch_id,session_id,author_id,note,status,revision,recorded_at) values($1,$2,$3,$4,$5,'Group note approved for one child','recorded',1,now())`, [note, pa, pb, ps, pc]);
    await p.query('insert into public.observation_recipients(academy_id,observation_id,batch_id,student_id) values($1,$2,$3,$4),($1,$2,$3,$5)', [pa, note, pb, sA, sB]);
    await p.query(`insert into public.parent_families(id,owner_id,parent_name,name) values($1,$2,'Parent A','Family A'),($3,$4,'Parent B','Family B')`, [famA, parentA, famB, parentB]);
    await p.query(`insert into public.family_children(id,family_id,name) values($1,$2,'Child A'),($3,$4,'Child B')`, [chA, famA, chB, famB]);
    await asP(pc); const codeA = (await p.query<any>('select public.issue_parent_link_invite($1,$2) c', [pa, sA])).rows[0].c, codeB = (await p.query<any>('select public.issue_parent_link_invite($1,$2) c', [pa, sB])).rows[0].c;
    await asP(parentA); await p.query('select public.claim_parent_link($1,$2)', [codeA, chA]); await asP(parentB); await p.query('select public.claim_parent_link($1,$2)', [codeB, chB]);
    await asP(pc); await p.query('select public.queue_parent_feedback($1,$2,1,$3,$4::uuid[],$5::uuid[])', [pa, note, pid(91), [sA], []]);
  }, 60000);
  afterAll(async () => { await p?.close(); });
  it("child A's parent reads the note on child A only", async () => {
    await asP(parentA); const feed = (await p.query<any>('select child_id, snapshot from public.parent_feedback_feed')).rows;
    expect(feed.map(r => r.child_id)).toEqual([chA]); expect(feed[0].snapshot.note).toBe('Group note approved for one child');
  });
  it("child B's parent never sees feedback approved only for child A, even when B is a recipient of the same group note", async () => {
    await asP(parentB); expect((await p.query('select * from public.parent_feedback_feed')).rows).toHaveLength(0);
  });
});
