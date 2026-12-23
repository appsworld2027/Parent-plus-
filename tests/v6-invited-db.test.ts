// Coach Plus V6 invited coach (V6-SCR-10 to 14, V6-ACT-23/24): validates supabase/candidates/202612231600_v6_invited.sql on a DISPOSABLE
// in-memory database (PGlite). Never applied to any Supabase project. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, stranger, unconfirmed] = [1, 2, 3, 4].map(id);
const [academy, batchA, batchB, kid1, kid2] = [11, 31, 32, 41, 42].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (sql: string, params: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(sql, params); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return `${(e as { code?: string }).code ?? ''} ${(e as Error).message}`; } };
const call = async <T = any>(sql: string, params: unknown[] = []) => (await db.query<{ r: T }>(`select ${sql} r`, params)).rows[0].r;
const state = (t: string | null) => call(`public.v6_invite_state($1)`, [t]);
const invite = async (batch: string | null = batchA, email: string | null = null, profile: object | null = null) => {
  await as(owner); const r = await call<{ id: string; token: string }>(`public.create_coach_invite($1,$2,$3::jsonb,$4)`, [academy, batch, profile && JSON.stringify(profile), email]); return r;
};
const accept = (t: string) => call(`public.v6_accept_invite($1)`, [t]);

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec('reset role');
  for (const [u, e, c] of [[owner, 'o@example.test', true], [coach, 'c@example.test', true], [stranger, 's@example.test', true], [unconfirmed, 'u@example.test', false]] as const)
    await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,$3,false)', [u, e, c ? new Date().toISOString() : null]);
  await db.query(`insert into public.profiles(id,display_name) values ($1,'Fictional Owner Meera')`, [owner]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Clay Studio')`, [academy, owner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Beginners'),($3,$2,'Fictional Advanced')`, [batchA, academy, batchB]);
  for (const [k, age] of [[kid1, 5], [kid2, 7]] as const) {
    await db.query(`insert into public.students(id,academy_id,name,age_years) values ($1,$2,'Fictional Child',$3)`, [k, academy, age]);
    await db.query(`insert into public.enrolments(academy_id,student_id,batch_id) values ($1,$2,$3)`, [academy, k, batchA]);
  }
  // Two sessions of Beginners and one of the class the coach is NOT given, inside the next 7 days; one far away and one cancelled.
  const session = (b: string, days: number, status = 'scheduled') => db.query(`insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at,status) values ($1,$2, now() + ($3 || ' days')::interval, now() + ($3 || ' days')::interval + interval '1 hour', $4)`, [academy, b, String(days), status]);
  await session(batchA, 1); await session(batchA, 3); await session(batchA, 20); await session(batchA, 2, 'cancelled'); await session(batchB, 1);
  for (const f of ['202612161010_fb16_spaces', '202612161100_fb16_s3_coach_profile', '202612161020_fb16_links_invites', '202612161021_fb16_accept_invite_class_recheck', '202612211000_onboarding_v2', '202612231600_v6_invited', '202612231610_v6_invited_weekly']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec(readFileSync('supabase/candidates/202612231610_v6_invited_weekly.sql', 'utf8')); // replay must be safe
  await db.exec('reset role');
  await db.query(`insert into public.coach_profile(user_id,gender,expertise) values ($1,'F','{gymnastics,drawing}')`, [owner]);
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

// QA-DEF-13486: what the app reads to tell "no class yet" from "no longer allowed". The rule itself is older SQL.
describe('a coach invited without a class', () => {
  it('has the class list refused, can still read their own live grant, and reads none once removed', async () => {
    await db.exec('reset role');
    for (const f of ['202612070320_staff_coach_read', '202612070330_staff_admin_read']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
    const t = await invite(null); await as(coach); await accept(t.token);
    const list = `select * from public.staff_batch_list('${academy}')`;
    const mine = `select id from public.academy_staff where academy_id='${academy}' and user_id='${coach}' and role='coach' and revoked_at is null`;
    expect(await err(list)).toMatch(/42501/);
    expect((await db.query(mine)).rows).toHaveLength(1);
    await db.exec(`reset role; update public.academy_staff set revoked_at = now() where user_id = '${coach}'`);
    await as(coach); expect((await db.query(mine)).rows).toHaveLength(0);
  });
});

describe('v6_invite_state: nothing about the academy before the token is valid', () => {
  it('a valid link shows the academy, its owner and the class', async () => {
    const t = await invite();
    await as(coach);
    expect(await state(t.token)).toEqual({ status: 'valid', academy_name: 'Fictional Clay Studio', owner_name: 'Fictional Owner Meera', class_name: 'Fictional Beginners', subject: 'gymnastics' });
  });
  it('NEGATIVE: unknown, malformed, empty, own and other-address links are all just "wrong"', async () => {
    const t = await invite(batchA, 'c@example.test');
    await as(owner); expect(await state(t.token)).toEqual({ status: 'wrong' });
    await as(stranger);
    for (const x of [t.token, 'f'.repeat(64), 'nonsense', '', null]) expect(await state(x)).toEqual({ status: 'wrong' });
  });
  it('NEGATIVE: expired and revoked links say which, and show nothing else', async () => {
    const a = await invite(), b = await invite();
    await db.exec('reset role');
    await db.query(`update public.academy_invites set expires_at = now() - interval '1 minute' where id = $1`, [a.id]);
    await as(owner); await db.query(`select public.revoke_coach_invite($1)`, [b.id]);
    await as(coach);
    expect(await state(a.token)).toEqual({ status: 'expired' });
    expect(await state(b.token)).toEqual({ status: 'revoked' });
    expect(await err(`select public.v6_accept_invite($1)`, [a.token])).toMatch(/42501/);
    expect(await err(`select public.v6_accept_invite($1)`, [b.token])).toMatch(/42501/);
  });
  it('NEGATIVE: unconfirmed and signed-out callers get nothing', async () => {
    const t = await invite();
    await as(unconfirmed); expect(await err(`select public.v6_invite_state($1)`, [t.token])).toMatch(/42501/);
    await db.exec('reset role; set role anon'); expect(await err(`select public.v6_invite_state($1)`, [t.token])).not.toBe('');
  });
});

describe('v6_accept_invite and the saved place', () => {
  it('accepts once; the same coach can open the link again and continue where they were', async () => {
    const t = await invite(batchA, null, { name: 'Fictional Asha', gender: 'F' });
    await as(coach);
    expect(await accept(t.token)).toMatchObject({ step: 'verify' });
    expect(await state(t.token)).toMatchObject({ status: 'joined', step: 'verify', academy_name: 'Fictional Clay Studio', suggested_name: 'Fictional Asha' });
    await db.query(`select public.v6_invited_step($1,'profile')`, [t.token]);
    expect(await accept(t.token)).toMatchObject({ step: 'profile' }); // a double tap changes nothing
    expect(await state(t.token)).toMatchObject({ status: 'joined', step: 'profile' });
  });
  it('NEGATIVE: a second person opening the same link gains nothing', async () => {
    const t = await invite();
    await as(coach); await accept(t.token);
    await as(stranger);
    expect(await state(t.token)).toEqual({ status: 'used' });
    expect(await err(`select public.v6_accept_invite($1)`, [t.token])).toMatch(/42501/);
    expect(await err(`select public.v6_invited_step($1,'done')`, [t.token])).toMatch(/42501/);
    expect(await call(`public.v6_invited_classes($1)`, [t.token])).toEqual([]);
    await db.exec('reset role');
    expect((await db.query(`select 1 from public.academy_staff where user_id = $1`, [stranger])).rows).toHaveLength(0);
  });
  it('NEGATIVE: when the academy removes the coach, the saved place opens nothing', async () => {
    const t = await invite();
    await as(coach); await accept(t.token);
    await db.exec('reset role'); await db.query(`update public.academy_staff set revoked_at = now() where user_id = $1`, [coach]);
    await as(coach);
    expect(await state(t.token)).toEqual({ status: 'revoked' });
    expect(await call(`public.v6_invited_classes($1)`, [t.token])).toEqual([]);
  });
  it('done is final and the suggested name is then dropped; an unknown step is refused', async () => {
    const t = await invite(batchA, null, { name: 'Fictional Asha' });
    await as(coach); await accept(t.token);
    expect(await err(`select public.v6_invited_step($1,'fees')`, [t.token])).toMatch(/22023/);
    await db.query(`select public.v6_invited_step($1,'done')`, [t.token]);
    await db.query(`select public.v6_invited_step($1,'role')`, [t.token]);
    expect(await state(t.token)).toEqual({ status: 'used' });
  });
});

describe('V6 "You will not get a second workspace": accepting creates no academy', () => {
  const mine = async (u: string) => { await db.exec('reset role'); return (await db.query<{ n: number }>(`select count(*)::int n from public.academies where owner_id = $1`, [u])).rows[0].n; };
  it('a new coach joins the inviting academy only, with a name on record, and a retry changes nothing', async () => {
    const t = await invite(batchA, null, { name: 'Fictional Asha' });
    await as(coach); await accept(t.token); await accept(t.token);
    expect(await mine(coach)).toBe(0);
    expect((await db.query(`select display_name from public.profiles where id = $1`, [coach])).rows).toEqual([{ display_name: 'Fictional Asha' }]);
    expect((await db.query(`select role, batch_ids from public.academy_staff where user_id = $1`, [coach])).rows).toEqual([{ role: 'coach', batch_ids: [batchA] }]);
    expect((await db.query(`select status, coach_space_id from public.academy_links where coach_user_id = $1`, [coach])).rows).toEqual([{ status: 'active', coach_space_id: null }]);
    await as(owner); expect((await call<any[]>(`public.list_coach_invites($1)`, [academy]))[0]).toMatchObject({ status: 'accepted', profile: null });
  });
  it('a coach who already owns an academy keeps it, with its name, and gets no other', async () => {
    await db.query(`insert into public.profiles(id,display_name) values ($1,'Fictional Own Name')`, [coach]);
    await db.query(`insert into public.academies(owner_id,name) values ($1,'Fictional Own Studio')`, [coach]);
    const t = await invite(batchA, null, { name: 'Typed By Owner' });
    await as(coach); await accept(t.token);
    expect(await mine(coach)).toBe(1);
    expect((await db.query(`select display_name from public.profiles where id = $1`, [coach])).rows).toEqual([{ display_name: 'Fictional Own Name' }]);
    expect((await db.query(`select (l.coach_space_id = a.id) linked from public.academy_links l join public.academies a on a.owner_id = l.coach_user_id where l.coach_user_id = $1`, [coach])).rows).toEqual([{ linked: true }]);
  });
  it('NEGATIVE: no token, the owner, a withdrawn class and an already-joined admin grant nothing', async () => {
    const t = await invite(batchA);
    await as(coach); expect(await err(`select public.v6_accept_invite($1)`, ['f'.repeat(64)])).toMatch(/42501/);
    await as(owner); expect(await err(`select public.v6_accept_invite($1)`, [t.token])).toMatch(/42501/);
    await db.exec('reset role'); await db.query(`insert into public.academy_staff(academy_id,user_id,role,batch_ids,granted_by) values ($1,$2,'admin','{}',$3)`, [academy, stranger, owner]);
    await as(stranger); expect(await err(`select public.v6_accept_invite($1)`, [t.token])).toMatch(/42501/);
    await db.exec('reset role'); await db.query(`update public.batches set archived_at = now() where id = $1`, [batchA]);
    await as(coach); expect(await err(`select public.v6_accept_invite($1)`, [t.token])).toMatch(/42501/);
    expect(await mine(coach)).toBe(0);
    expect((await db.query(`select 1 from public.academy_staff where user_id = $1`, [coach])).rows).toHaveLength(0);
  });
});

describe('v6_invited_classes: only the classes given to this coach', () => {
  it('lists the assigned class with its days, weekly sessions and ages; never the other class', async () => {
    const t = await invite(batchA);
    await as(coach); await accept(t.token);
    const rows = await call<any[]>(`public.v6_invited_classes($1)`, [t.token]);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ name: 'Fictional Beginners', sessions: 2, age_min: 5, age_max: 7 });
    expect(rows[0].days).toHaveLength(2);
    for (const d of rows[0].days) expect(d).toBeGreaterThanOrEqual(1);
  });
  it('a weekly class keeps its day when this week\'s date is a holiday or cancelled, and counts as one session a week', async () => {
    const t = await invite(batchA);
    await db.exec('reset role');
    await db.query(`delete from public.class_sessions where batch_id = $1`, [batchA]);
    // Every day of the week, weekly for four weeks; the third day from now is missing this week only.
    for (let day = 1; day <= 28; day++) if (day !== 3) await db.query(`insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) select $1,$2,d,d + interval '1 hour' from (select date_trunc('day', now()) + ($3 || ' days')::interval + interval '10 hours' as d) x`, [academy, batchA, String(day)]);
    await as(coach); await accept(t.token);
    const [row] = await call<any[]>(`public.v6_invited_classes($1)`, [t.token]);
    expect(row.days).toEqual([1, 2, 3, 4, 5, 6, 7]); expect(row.sessions).toBe(7);
  });
  it('an invite with no class gives an empty list', async () => {
    const t = await invite(null);
    await as(coach); await accept(t.token);
    expect(await call(`public.v6_invited_classes($1)`, [t.token])).toEqual([]);
  });
});

describe('Ask the owner to change it', () => {
  it('reaches the owner once, names the coach, and the owner can clear it', async () => {
    const t = await invite();
    await as(coach); await accept(t.token);
    await db.query(`select public.v6_ask_role_change($1)`, [t.token]);
    await db.query(`select public.v6_ask_role_change($1)`, [t.token]);
    await as(owner);
    const list = await call<any[]>(`public.v6_role_requests($1)`, [academy]);
    expect(list).toHaveLength(1);
    await db.query(`select public.v6_role_request_seen($1)`, [list[0].id]);
    expect(await call(`public.v6_role_requests($1)`, [academy])).toEqual([]);
  });
  it('NEGATIVE: a stranger cannot send, read or clear them', async () => {
    const t = await invite();
    await as(coach); await accept(t.token); await db.query(`select public.v6_ask_role_change($1)`, [t.token]);
    await as(owner); const [row] = await call<any[]>(`public.v6_role_requests($1)`, [academy]);
    await as(stranger);
    for (const [sql, p] of [[`select public.v6_ask_role_change($1)`, t.token], [`select public.v6_role_requests($1)`, academy], [`select public.v6_role_request_seen($1)`, row.id]] as const) expect(await err(sql, [p])).toMatch(/42501/);
    expect(await err(`select * from public.coach_role_requests`)).toMatch(/42501/);
  });
});
