// P143 (14 Dec 2026): proves testing/v4plus/seed/founder-accounts.sql on a DISPOSABLE in-memory database (PGlite) loaded with the
// applied migration chain plus the V4+ persona candidate. Fictional data only; nothing here touches a hosted project.
// Proves: the seed runs end to end through the app's own write paths; it is idempotent (a second run adds no rows); every row is
// owned by the right coach; no cross-academy rows; no phone, e-mail or address text in seeded free text; prefs.space is true for
// exactly the 7 founder accounts; a missing account stops the whole seed; the README rollback removes the seeded rows only.
// P126 review of #472 (P125, 14 Dec): data the founder made before the seed (an academy with its own batch, child, enrolment and
// class; a persona with their own look and space choice) survives the seed and the rollback, and keeps its name and look.
import { readFileSync, readdirSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { looksLikeContact } from '../../src/coachpage/page';
import { supabaseDatabase } from '../support/supabaseDatabase';

const SEED = readFileSync('testing/v4plus/seed/founder-accounts.sql', 'utf8');
const README = readFileSync('testing/v4plus/seed/README.md', 'utf8');
const ROLLBACK = README.split('```sql')[1]?.split('```')[0] ?? '';
const EMAILS = ['drawing_1', 'gymnastic', 'skates', 'music', 'dance', 'phonetics', 'karate'].map(k => `test_ankit_${k}@test.com`);
const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const BYSTANDER = id(99);
const [OWN_ACADEMY, OWN_BATCH, OWN_KID, OWN_CLASS] = [91, 92, 93, 94].map(id);
const DRAWING = id(1), PHONETICS = id(6), KARATE = id(7);
// Applied on parentplus-dev (same list as tests/attendance-rls-set-form-chain-db.test.ts) plus the money and cleanup candidates
// the seed's fee calls and the rollback rely on, and the V4+ persona candidate (prerequisite named in the seed header).
const CANDIDATES = ['202611270022_verified_email_gate', '202611270023_provider_verification', '202611270026_class_announcements', '202611280030_web_push',
  '202611290034_coach_plus_p5', '202611290034_teaching_path', '202611290040_coach_page', '202611290050_security_hardening', '202611300073_followups',
  '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent',
  '202612010071_fee_invoice_disputes', '202612020010_enrolment_pause_resume', '202612051320_announcement_delivery', '202612051400_money_v5',
  '202612051510_staff_roles_matrix', '202612051810_attendance_no_double_save', '202612051850_announcement_preview_once', '202612051860_announcement_send_rate_limit',
  '202612061900_announcement_post_fails_closed', '202612062300_attendance_class_day_guard', '202612070100_qa_cleanup_immutable_bypass',
  '202612070320_staff_coach_read', '202612070330_staff_admin_read', '202612070600_staff_coach_attendance_writes', '202612131800_coach_persona'];

let db: PGlite;
const q = async <T = Record<string, unknown>>(sql: string, p: unknown[] = []) => (await db.query<T>(sql, p)).rows;
const n = async (sql: string, p: unknown[] = []) => Number((await q<{ n: number }>(sql, p))[0].n);
const SEEDED_TABLES = ['batches', 'students', 'enrolments', 'class_sessions', 'attendance', 'observations', 'fee_invoices', 'fee_payments'];
async function counts() {
  const out: Record<string, number> = {};
  for (const t of [...SEEDED_TABLES, 'academies', 'coach_persona']) out[t] = await n(`select count(*)::int n from public.${t}`);
  return out;
}

beforeAll(async () => {
  db = await supabaseDatabase();
  // Supabase's own definitions: auth.uid() also reads request.jwt.claims (the form the seed sets), auth.role() the role claim.
  await db.exec(`create or replace function auth.uid() returns uuid language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.sub', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub'))::uuid $$;
    create or replace function auth.role() returns text language sql stable as $$ select coalesce(nullif(current_setting('request.jwt.claim.role', true), ''), (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'role'))::text $$;`);
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of CANDIDATES) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [i, e] of EMAILS.entries()) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [id(i + 1), e]);
  // A bystander coach with their own academy and persona: the seed must not touch them.
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'bystander@example.test',now(),false)`, [BYSTANDER]);
  await db.query(`insert into public.academies(owner_id,name) values ($1,'Fictional Bystander')`, [BYSTANDER]);
  await db.query(`insert into public.coach_persona(user_id,prefs) values ($1,'{"space":false}')`, [BYSTANDER]);
  // Founder data from before the seed: the drawing coach already has an academy with a batch, a child, an enrolment and a class;
  // the phonetics coach already chose a look and switched the space on; the karate coach has a persona row without the space.
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Founder Own Studio')`, [OWN_ACADEMY, DRAWING]);
  await db.query(`insert into public.batches(id,academy_id,name,room) values ($1,$2,'Founder Sketch Club','Home studio')`, [OWN_BATCH, OWN_ACADEMY]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Founderkid')`, [OWN_KID, OWN_ACADEMY]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2026-11-01')`, [OWN_ACADEMY, OWN_KID, OWN_BATCH]);
  await db.query(`insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values ($1,$2,$3,now()+interval '3 days',now()+interval '3 days 1 hour')`, [OWN_CLASS, OWN_ACADEMY, OWN_BATCH]);
  await db.query(`insert into public.coach_persona(user_id,display_name,theme_key,prefs) values ($1,'Own look','mint','{"space":true,"primary":"phonetics"}')`, [PHONETICS]);
  await db.query(`insert into public.coach_persona(user_id,display_name,prefs) values ($1,'Karate own','{"primary":"general"}')`, [KARATE]);
}, 180_000);
afterAll(async () => { await db?.close(); });

describe('founder test accounts seed (testing/v4plus/seed/founder-accounts.sql)', () => {
  let first: Record<string, number>;
  let baseline: Record<string, number>;

  it('stops and writes nothing when one of the 7 accounts is missing', async () => {
    await db.exec(`update auth.users set email='renamed@example.test' where id='${id(7)}'`);
    const before = await counts();
    baseline = before;
    await expect(db.exec(SEED)).rejects.toThrow(/test_ankit_karate@test.com/);
    await db.exec('rollback; reset role');
    expect(await counts()).toEqual(before);
    await db.exec(`update auth.users set email='test_ankit_karate@test.com' where id='${id(7)}'`);
  });

  it('runs end to end and gives every coach a rich space', async () => {
    await db.exec(SEED);
    first = await counts();
    const rows = await q<{ email: string; batches: number; students: number; past: number; future: number; marked: number; obs: number; inv: number; paid: number; overdue: number }>(`
      select u.email,
        (select count(*)::int from public.batches b where b.academy_id=a.id and b.id<>$2) batches,
        (select count(*)::int from public.students s where s.academy_id=a.id and s.id<>$3) students,
        (select count(*)::int from public.class_sessions c where c.academy_id=a.id and c.ends_at<=now()) past,
        (select count(*)::int from public.class_sessions c where c.academy_id=a.id and c.starts_at>now()) future,
        (select count(*)::int from public.class_sessions c where c.academy_id=a.id and c.attendance_revision>0) marked,
        (select count(*)::int from public.observations o where o.academy_id=a.id and o.status='recorded') obs,
        (select count(*)::int from public.fee_invoices f where f.academy_id=a.id) inv,
        (select count(*)::int from public.fee_invoice_balances f where f.academy_id=a.id and f.balance_paise=0) paid,
        (select count(*)::int from public.fee_invoice_balances f join public.fee_invoices i on i.id=f.id where i.academy_id=a.id and f.balance_paise>0 and i.due_on<current_date) overdue
      from auth.users u join public.academies a on a.owner_id=u.id where u.id<>$1 order by u.email`, [BYSTANDER, OWN_BATCH, OWN_KID]);
    expect(rows).toHaveLength(7);
    for (const r of rows) {
      expect(r.batches, r.email).toBeGreaterThanOrEqual(2);
      expect(r.batches, r.email).toBeLessThanOrEqual(3);
      expect(r.students, r.email).toBeGreaterThanOrEqual(6);
      expect(r.students, r.email).toBeLessThanOrEqual(12);
      expect(r.past, r.email).toBeGreaterThan(0);
      expect(r.future, r.email).toBeGreaterThan(0);
      expect(r.marked, r.email).toBeGreaterThan(0);
      expect(r.obs, r.email).toBeGreaterThanOrEqual(2);
      expect(r.inv, r.email).toBe(3);
      expect(r.paid, r.email).toBe(1);
      expect(r.overdue, r.email).toBeGreaterThanOrEqual(1);
    }
    // A realistic attendance mix, not all present.
    const marks = await q<{ status: string }>(`select distinct status from public.attendance`);
    expect(marks.map(m => m.status).sort()).toEqual(['absent', 'late', 'present']);
  });

  it('varies the lifecycle: one new coach (< 14 days), established coaches (> 56 days), one returning', async () => {
    const first = await q<{ email: string; days: number }>(`select u.email, extract(day from now() - min(c.ends_at))::int days from auth.users u
      join public.academies a on a.owner_id=u.id join public.class_sessions c on c.academy_id=a.id where c.ends_at<=now() group by u.email`);
    const days = Object.fromEntries(first.map(r => [r.email, r.days]));
    expect(days['test_ankit_skates@test.com']).toBeLessThan(14);
    expect(days['test_ankit_drawing_1@test.com']).toBeGreaterThanOrEqual(56);
    expect(days['test_ankit_dance@test.com']).toBeGreaterThanOrEqual(56);
    const back = await q<{ seen: string }>(`select p.prefs->>'lastSeenAt' seen from public.coach_persona p join auth.users u on u.id=p.user_id where u.email='test_ankit_music@test.com'`);
    expect(Date.now() - Date.parse(back[0].seen)).toBeGreaterThanOrEqual(14 * 86_400_000);
  });

  it('is idempotent: a second run adds no rows and changes no counts', async () => {
    await db.exec(SEED);
    expect(await counts()).toEqual(first);
  });
  // P148 (flaky, found by P138): a class that ends between two runs must not be marked by the second run. The seed reads one
  // cutoff per run (the start of the coach's local day), so a class finishing later today never flips between runs.
  it('is idempotent even when a class ends between the two runs (time passes)', async () => {
    await db.exec('reset role');
    const s = (await q<{ id: string; tz: string }>(`select cs.id, a.timezone tz from public.class_sessions cs join public.academies a on a.id = cs.academy_id
      where cs.ends_at > now() and cs.attendance_revision = 0 and cs.status = 'scheduled' and a.owner_id <> $1 order by cs.starts_at limit 1`, [BYSTANDER]))[0];
    expect(s).toBeDefined();
    // "Time passes": the class now ended a moment ago, but still today in the academy's own time zone.
    await db.query(`update public.class_sessions set ends_at = greatest(now() - interval '1 second', (date_trunc('day', now() at time zone $2) at time zone $2) + interval '1 second'),
      starts_at = greatest(now() - interval '1 second', (date_trunc('day', now() at time zone $2) at time zone $2) + interval '1 second') - interval '45 minutes' where id = $1`, [s.id, s.tz]);
    const before = await counts();
    await db.exec(SEED);
    expect(await counts()).toEqual(before);
  });

  // P147 LOW on #505: the cutoff is the start of the coach's LOCAL day (Asia/Kolkata here). A class ending just after local
  // midnight stays unmarked and one ending well before it is marked, so a cutoff of tomorrow (today + 1), a UTC calendar day,
  // or today::timestamp read in the session time zone (UTC) are all caught.
  it('the attendance cutoff is the start of the local day: today\'s classes stay unmarked, yesterday\'s are marked', async () => {
    await db.exec('reset role');
    const s = (await q<{ academy: string; tz: string }>(`select a.id academy, a.timezone tz from public.academies a
      where a.owner_id <> $1 and exists (select 1 from public.class_sessions cs where cs.academy_id = a.id and cs.ends_at > now() and cs.attendance_revision = 0)
      order by a.id limit 1`, [BYSTANDER]))[0];
    expect(s.tz).toBe('Asia/Kolkata');
    const ids = (await q<{ id: string; batch_id: string }>(`select cs.id, cs.batch_id from public.class_sessions cs where cs.academy_id = $1 and cs.ends_at > now() + interval '2 days'
      and cs.attendance_revision = 0 and cs.status = 'scheduled'
      and exists (select 1 from public.class_sessions p where p.batch_id = cs.batch_id and p.attendance_revision > 0) -- seeded batches only (the seed marks their past classes); fixture batches are never marked, so picking one made this test depend on the time of day
      order by cs.starts_at limit 3`, [s.academy]));
    expect(ids).toHaveLength(3);
    const midnight = `(date_trunc('day', now() at time zone $2) at time zone $2)`;
    const move = (id: string, from: string, to: string) => db.query(`update public.class_sessions set starts_at = ${midnight} + interval '${from}', ends_at = ${midnight} + interval '${to}' where id = $1`, [id, s.tz]);
    await move(ids[0].id, '-95 minutes', '-50 minutes');  // A: yesterday (local) → must be marked
    await move(ids[1].id, '-46 minutes', '-1 minute');    // B: the latest past class (may be left unmarked on purpose)
    await move(ids[2].id, '15 minutes', '60 minutes');    // C: today (local), even if it has already ended → must stay unmarked
    await db.exec(SEED);
    const rev = async (id: string) => (await q<{ r: number }>('select attendance_revision r from public.class_sessions where id = $1', [id]))[0].r;
    expect(await rev(ids[0].id)).toBeGreaterThan(0);
    expect(await rev(ids[2].id)).toBe(0);
  });

  it('turns the V4+ space on for exactly the 7 founder accounts, with the declared persona', async () => {
    const on = await q<{ email: string }>(`select u.email from public.coach_persona p join auth.users u on u.id=p.user_id where p.prefs->'space'='true'::jsonb order by 1`);
    expect(on.map(r => r.email)).toEqual([...EMAILS].sort());
    const persona = await q<{ email: string; style: string; type: string; primary: string; theme: string }>(`select u.email, p.avatar->>'style' style,
      p.prefs->>'coachType' type, p.prefs->>'primary' primary, p.theme_key theme from public.coach_persona p join auth.users u on u.id=p.user_id where u.id<>$1`, [BYSTANDER]);
    const by = Object.fromEntries(persona.map(r => [r.email, r]));
    expect(by['test_ankit_gymnastic@test.com']).toMatchObject({ style: 'male', type: 'independent', primary: 'gymnastics' });
    expect(by['test_ankit_skates@test.com']).toMatchObject({ style: 'male', type: 'academy_owner', primary: 'general' });
    expect(by['test_ankit_music@test.com']).toMatchObject({ style: 'female', type: 'home_tutor', primary: 'music' });
    // A coach who already had a persona keeps their own look; only the space switch is added (when it was not set).
    expect(by['test_ankit_phonetics@test.com']).toMatchObject({ style: null, theme: 'mint', primary: 'phonetics' });
    expect(by['test_ankit_karate@test.com']).toMatchObject({ style: null, primary: 'general' });
    expect((await q(`select display_name, prefs from public.coach_persona where user_id=$1`, [PHONETICS]))[0]).toEqual({ display_name: 'Own look', prefs: { space: true, primary: 'phonetics' } });
    expect((await q(`select display_name, prefs from public.coach_persona where user_id=$1`, [KARATE]))[0]).toEqual({ display_name: 'Karate own', prefs: { primary: 'general', space: true, seededSpace: true } });
    expect(by['test_ankit_drawing_1@test.com']).toMatchObject({ style: 'female', type: 'independent', primary: 'drawing' });
    expect(by['test_ankit_dance@test.com']).toMatchObject({ style: 'female', type: 'independent', primary: 'dance' });
    expect((await q(`select prefs from public.coach_persona where user_id=$1`, [BYSTANDER]))[0]).toEqual({ prefs: { space: false } });
  });

  it('keeps an existing academy, its name and its own batch, child, enrolment and class', async () => {
    expect(await q(`select id, name from public.academies where owner_id=$1`, [DRAWING])).toEqual([{ id: OWN_ACADEMY, name: 'Founder Own Studio' }]);
    expect(await n(`select count(*)::int n from public.batches where id=$1 and name='Founder Sketch Club'`, [OWN_BATCH])).toBe(1);
    expect(await n(`select count(*)::int n from public.enrolments where student_id=$1 and starts_on='2026-11-01'`, [OWN_KID])).toBe(1);
    expect(await n(`select count(*)::int n from public.class_sessions where id=$1`, [OWN_CLASS])).toBe(1);
  });

  it('owns every row by the right coach and leaves no cross-academy rows', async () => {
    expect(await n(`select count(*)::int n from public.academies where owner_id=$1`, [BYSTANDER])).toBe(1);
    expect(await n(`select count(*)::int n from public.batches b join public.academies a on a.id=b.academy_id where a.owner_id=$1`, [BYSTANDER])).toBe(0);
    for (const t of ['enrolments', 'class_sessions', 'attendance', 'fee_invoices']) {
      expect(await n(`select count(*)::int n from public.${t} x join public.batches b on b.id=x.batch_id where b.academy_id<>x.academy_id`.replace('x.batch_id', t === 'fee_invoices' ? '(select e.batch_id from public.enrolments e where e.id=x.enrolment_id)' : 'x.batch_id')), t).toBe(0);
    }
    expect(await n(`select count(*)::int n from public.attendance x join public.students s on s.id=x.student_id where s.academy_id<>x.academy_id`)).toBe(0);
    expect(await n(`select count(*)::int n from public.observation_recipients r join public.observations o on o.id=r.observation_id join public.students s on s.id=r.student_id where s.academy_id<>o.academy_id`)).toBe(0);
    // Created by the coach themself (auth.uid() during the write), not by a service role.
    expect(await n(`select count(*)::int n from public.fee_invoices f join public.academies a on a.id=f.academy_id where f.created_by is distinct from a.owner_id`)).toBe(0);
    expect(await n(`select count(*)::int n from public.fee_payments f join public.academies a on a.id=f.academy_id where f.recorded_by is distinct from a.owner_id`)).toBe(0);
    // Ids are derived from the owning coach, so each seeded batch id is reproducible from its academy owner.
    expect(await n(`select count(*)::int n from public.batches b join public.academies a on a.id=b.academy_id where a.owner_id<>$1
      and b.id<>$2 and b.id not in (select md5(a.owner_id::text||':batch:'||k)::uuid from unnest(array['art','maths','english','floor','tumble','begin','speed','weekend','keys','vocal','bolly','yoga','contemp','start','read','white','yellow','self']) k)`, [BYSTANDER, OWN_BATCH])).toBe(0);
  });

  it('stores no phone, e-mail or address text in seeded free text, and no guardian contact', async () => {
    const texts = await q<{ t: string }>(`select name t from public.academies union all select name from public.batches union all select room from public.batches
      union all select name from public.students union all select note from public.observations union all select reference from public.fee_payments
      union all select display_name from public.coach_persona union all select display_name from public.profiles`);
    expect(texts.length).toBeGreaterThan(80);
    for (const { t } of texts) {
      expect(looksLikeContact(t), t).toBe(false);
      expect(t, t).not.toMatch(/@|\d{5,}|\b(road|street|lane|flat|sector|nagar|tower|block|pin ?code)\b/i);
    }
    expect(await n(`select count(*)::int n from public.student_contacts`)).toBe(0);
  });

  it('the README rollback removes only the rows the seed made, and only the space switch the seed set', async () => {
    expect(ROLLBACK).toContain('delete from public.fee_payments');
    await db.exec(ROLLBACK);
    await db.exec('reset role');
    // Back to exactly the pre-seed rows (the founder's own batch, child, enrolment and class survive). Academies and
    // coach_persona rows stay (only the seed's space switch is removed), so those are checked separately below.
    const after = await counts();
    for (const t of SEEDED_TABLES) expect(after[t], t).toBe(baseline[t]);
    // Academies (and the profile name) are kept: the coach may have made theirs before or after the seed.
    expect(after.academies).toBe(first.academies);
    expect(await n(`select count(*)::int n from public.batches where id=$1`, [OWN_BATCH])).toBe(1);
    expect(await n(`select count(*)::int n from public.students where id=$1`, [OWN_KID])).toBe(1);
    expect(await n(`select count(*)::int n from public.enrolments where student_id=$1`, [OWN_KID])).toBe(1);
    expect(await n(`select count(*)::int n from public.class_sessions where id=$1`, [OWN_CLASS])).toBe(1);
    expect(await n(`select count(*)::int n from public.academies where id=$1 and name='Founder Own Studio'`, [OWN_ACADEMY])).toBe(1);
    // The founder's own space choice stays; the seed's is gone, marker included.
    expect((await q(`select prefs from public.coach_persona where user_id=$1`, [PHONETICS]))[0]).toEqual({ prefs: { space: true, primary: 'phonetics' } });
    expect((await q(`select prefs from public.coach_persona where user_id=$1`, [KARATE]))[0]).toEqual({ prefs: { primary: 'general' } });
    expect(await n(`select count(*)::int n from public.coach_persona where (prefs ? 'space' or prefs ? 'seededSpace') and user_id not in ($1,$2)`, [BYSTANDER, PHONETICS])).toBe(0);
    expect(await n(`select count(*)::int n from public.academies where owner_id=$1`, [BYSTANDER])).toBe(1);
    expect((await q(`select prefs from public.coach_persona where user_id=$1`, [BYSTANDER]))[0]).toEqual({ prefs: { space: false } });
  });
});
