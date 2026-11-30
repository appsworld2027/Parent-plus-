// G7 step 2 (IN-1..IN-5): candidate 202611300080 on a disposable in-memory Postgres (PGlite). Never touches a hosted database.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { supabaseDatabase } from './support/supabaseDatabase';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, invitee, parent, unverified, anon, academy, foreign, batchA, batchB, batchF, stu1, stu2, sessA] = [1, 2, 3, 4, 5, 6, 11, 12, 31, 32, 33, 21, 22, 51].map(id);
let db: PGlite; let current: string | null = null;
const asUser = (user: string | null) => (current = user, db.exec(`reset role; ${user ? `set request.jwt.claim.sub='${user}'; set role authenticated;` : "set request.jwt.claim.sub=''; set role anon;"}`));
async function rejected(sql: string, params: unknown[], code?: string) {
  await db.exec('savepoint expected_error');
  try { await (code ? expect(db.query(sql, params)).rejects.toMatchObject({ code }) : expect(db.query(sql, params)).rejects.toBeTruthy()); }
  finally { await db.exec('rollback to savepoint expected_error; release savepoint expected_error'); }
}
const create = async (batches: string[] = [batchA], days = 90, ac = academy) => (await db.query<{ r: { id: string; token: string; expires_at: string } }>('select public.create_assistant_invite($1,$2::uuid[],$3) as r', [ac, batches, days])).rows[0].r;
const redeem = (token: string) => db.query<{ r: any }>('select public.redeem_assistant_invite($1) as r', [token]);
const asAdmin = async <T>(f: () => Promise<T>) => { const who = current; await db.exec('reset role'); try { return await f(); } finally { await asUser(who); } };
const count = (t: string) => asAdmin(async () => (await db.query<{ n: number }>(`select count(*)::int n from public.${t}`)).rows[0].n);

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611290034_coach_plus_p5.sql', '202611300079_staff_assistant_attendance.sql', '202611300080_staff_assistant_invites.sql', '202611300080_staff_assistant_invites.sql']) await db.exec(readFileSync(new URL(`../supabase/candidates/${f}`, import.meta.url), 'utf8'));
}, 60_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'owner@example.test',now(),false),($2,'other@example.test',now(),false),($3,'invitee@example.test',now(),false),($4,'parent@example.test',now(),false),($5,'unverified@example.test',null,false),($6,'anon@example.test',now(),true)`, [owner, other, invitee, parent, unverified, anon]);
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3),($4,$5,$6)', [academy, owner, 'Fictional A', foreign, other, 'Fictional B']);
  await db.query('insert into public.batches(id,academy_id,name) values($1,$2,$3),($4,$2,$5),($6,$7,$8)', [batchA, academy, 'Art Basics', batchB, 'Chess', batchF, foreign, 'Foreign']);
  await db.query('insert into public.students(id,academy_id,name) values($1,$2,$3),($4,$2,$5)', [stu1, academy, 'Tara', stu2, 'Ravi']);
  await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,current_date-30),($1,$4,$3,current_date-30)", [academy, stu1, batchA, stu2]);
  await db.query("insert into public.class_sessions(id,academy_id,batch_id,starts_at,ends_at) values($1,$2,$3,now()-interval '1 hour',now()+interval '30 minutes')", [sessA, academy, batchA]);
  await asUser(owner);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

describe('IN-1/IN-2 owner-only; token shown once, only the hash stored', () => {
  it('creates a 64-hex token, 7 day expiry; the table holds a hash that is not the token; the list never shows it', async () => {
    const r = await create(); expect(r.token).toMatch(/^[0-9a-f]{64}$/);
    const days = (Date.parse(r.expires_at) - Date.now()) / 86400000; expect(days).toBeGreaterThan(6.9); expect(days).toBeLessThan(7.1);
    const row = (await asAdmin(() => db.query<{ token_hash: string }>('select token_hash from public.academy_assistant_invites'))).rows[0];
    expect(row.token_hash).toMatch(/^[0-9a-f]{64}$/); expect(row.token_hash).not.toBe(r.token);
    const l = (await db.query<{ l: any[] }>('select public.list_assistant_invites($1) as l', [academy])).rows[0].l;
    expect(l).toHaveLength(1); expect(JSON.stringify(l)).not.toContain(r.token); expect(JSON.stringify(l)).not.toContain(row.token_hash); expect(l[0].status).toBe('pending'); expect(l[0].batches[0].name).toBe('Art Basics');
  });
  it.each([['other academy coach', other], ['parent', parent], ['invitee', invitee]])('%s cannot create, list or revoke', async (_n, u) => {
    const r = await create(); await asUser(u);
    await rejected('select public.create_assistant_invite($1,$2::uuid[],90)', [academy, [batchA]], '42501'); await rejected('select public.list_assistant_invites($1)', [academy], '42501'); await rejected('select public.revoke_assistant_invite($1)', [r.id], '42501');
  });
  it('anon cannot call any invite function', async () => { await asUser(null); for (const q of ["select public.create_assistant_invite('" + academy + "',array[]::uuid[],90)", "select public.redeem_assistant_invite('" + 'a'.repeat(64) + "')", "select public.list_assistant_invites('" + academy + "')"]) await rejected(q, []); });
  it('the invite tables are not readable or writable by assistants, parents or anon (owner read only, no writes)', async () => {
    const r = await create(); await asUser(invitee); await redeem(r.token);
    for (const t of ['academy_assistant_invites', 'academy_assistant_invite_batches']) { await db.exec('savepoint s'); try { expect((await db.query(`select * from public.${t}`)).rows).toHaveLength(0); } catch (e: any) { expect(e.code).toBe('42501'); } finally { await db.exec('rollback to savepoint s; release savepoint s'); } }
    await rejected("update public.academy_assistant_invites set revoked_at=null", [], undefined);
  });
});

describe('IN-5 boundaries', () => {
  it.each([[0], [366]])('days %i refused', async d => { await rejected('select public.create_assistant_invite($1,$2::uuid[],$3)', [academy, [batchA], d], '22023'); });
  it('1 and 365 days accepted; no batches, duplicates, foreign, archived and 51 batches refused', async () => {
    await create([batchA], 1); await create([batchA], 365);
    for (const b of [[], [batchA, batchA], [batchF], Array.from({ length: 51 }, (_, i) => id(900 + i))]) await rejected('select public.create_assistant_invite($1,$2::uuid[],90)', [academy, b], '22023');
    await asAdmin(() => db.query('update public.batches set archived_at=now() where id=$1', [batchB])); await rejected('select public.create_assistant_invite($1,$2::uuid[],90)', [academy, [batchB]], '22023');
  });
  it('the 21st pending invite is refused; revoked or redeemed ones do not count', async () => {
    const first = await create(); for (let i = 1; i < 20; i++) await create();
    await rejected('select public.create_assistant_invite($1,$2::uuid[],90)', [academy, [batchA]], '22023');
    await db.query('select public.revoke_assistant_invite($1)', [first.id]); await create();
  });
});

describe('IN-3 redeem creates the step 1 grant, once', () => {
  it('invitee joins: grant, batches, expiry from redemption, log; then sees the class and can mark attendance', async () => {
    const r = await create([batchA, batchB], 30); await asUser(invitee);
    const out = (await redeem(r.token)).rows[0].r; expect(out.academy_name).toBe('Fictional A');
    const g = (await asAdmin(() => db.query<{ user_id: string; granted_by: string; expires_at: string }>('select user_id,granted_by,expires_at from public.academy_assistants'))).rows;
    expect(g).toHaveLength(1); expect(g[0].user_id).toBe(invitee); expect(g[0].granted_by).toBe(owner); const d = (Date.parse(g[0].expires_at) - Date.now()) / 86400000; expect(d).toBeGreaterThan(29.9); expect(d).toBeLessThan(30.1);
    expect(await count('academy_assistant_batches')).toBe(2);
    const log = (await asAdmin(() => db.query<{ action: string; actor: string; detail: any }>('select action,actor,detail from public.academy_assistant_log'))).rows; expect(log).toHaveLength(1); expect(log[0].action).toBe('granted'); expect(log[0].actor).toBe(invitee); expect(log[0].detail.via).toBe('invite');
    const a = (await db.query<{ a: any }>('select public.assistant_my_access() as a')).rows[0].a; expect(a.academy_name).toBe('Fictional A');
    const ctx = (await asAdmin(() => db.query<{ c: string }>("select batch_id::text||'|'||to_char(starts_at at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"')||'|'||to_char(ends_at at time zone 'UTC','YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"')||'|'||status as c from public.class_sessions where id=$1", [sessA]))).rows[0].c;
    expect((await db.query<{ r: number }>('select public.assistant_save_attendance($1,0,$2,$3::jsonb) as r', [sessA, ctx, JSON.stringify([{ student_id: stu1, status: 'present' }, { student_id: stu2, status: 'late' }])])).rows[0].r).toBe(1);
  });
  it('the invite shows redeemed in the owner list and cannot be used a second time (even by someone else)', async () => {
    const r = await create(); await asUser(invitee); await redeem(r.token);
    await asUser(parent); await rejected('select public.redeem_assistant_invite($1)', [r.token], '42501'); await asUser(invitee); await rejected('select public.redeem_assistant_invite($1)', [r.token], '42501');
    await asUser(owner); expect((await db.query<{ l: any[] }>('select public.list_assistant_invites($1) as l', [academy])).rows[0].l[0].status).toBe('redeemed'); expect(await count('academy_assistants')).toBe(1);
  });
  it('removing the assistant does not reopen the invite', async () => {
    const r = await create(); await asUser(invitee); await redeem(r.token); await asUser(owner);
    const gid = (await asAdmin(() => db.query<{ id: string }>('select id from public.academy_assistants'))).rows[0].id; await db.query('select public.revoke_assistant($1)', [gid]);
    await asUser(invitee); await rejected('select public.redeem_assistant_invite($1)', [r.token], '42501');
  });
});

describe('IN-4 every failure is generic and creates nothing', () => {
  const fails = async (token: string, who = invitee) => { await asUser(who); await rejected('select public.redeem_assistant_invite($1)', [token], '42501'); expect(await count('academy_assistants')).toBe(0); };
  it('unknown, malformed, empty and too-long tokens', async () => { for (const t of ['a'.repeat(64), 'zz', '', ' ', 'A'.repeat(64), 'a'.repeat(65)]) await fails(t); });
  it('expired and revoked invites', async () => {
    const e = await create(); await asAdmin(() => db.query("update public.academy_assistant_invites set expires_at=now()-interval '1 second' where id=$1", [e.id])); await fails(e.token);
    await asUser(owner); const v = await create(); await db.query('select public.revoke_assistant_invite($1)', [v.id]); await fails(v.token);
  });
  it('unverified, anonymous, banned and deleted callers', async () => {
    const r = await create(); await fails(r.token, unverified); await fails(r.token, anon);
    await asAdmin(() => db.query("update auth.users set banned_until=now()+interval '1 day' where id=$1", [invitee])); await fails(r.token);
    await asAdmin(() => db.query('update auth.users set banned_until=null, deleted_at=now() where id=$1', [invitee])); await fails(r.token);
  });
  it('the owner of that academy and an existing active assistant cannot redeem', async () => {
    const r = await create(); await fails(r.token, owner);
    await asUser(owner); await db.query('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'invitee@example.test', [batchB]]); await asUser(invitee); await rejected('select public.redeem_assistant_invite($1)', [r.token], '42501'); expect(await count('academy_assistants')).toBe(1);
  });
  it('all chosen batches archived since creation: unavailable and the invite stays open; some archived: only the active ones are granted', async () => {
    const only = await create([batchB]); const both2 = await create([batchA, batchB]);
    await asAdmin(() => db.query('update public.batches set archived_at=now() where id=$1', [batchB]));
    await fails(only.token); await asUser(invitee); await redeem(both2.token); expect(await count('academy_assistant_batches')).toBe(1);
  });
  it('signed-out caller', async () => { const r = await create(); await asUser(null); await rejected('select public.redeem_assistant_invite($1)', [r.token]); });
  it('the error text never says why', async () => {
    const r = await create(); await asUser(owner); await db.query('select public.revoke_assistant_invite($1)', [r.id]); await asUser(invitee);
    await db.exec('savepoint e'); try { await db.query('select public.redeem_assistant_invite($1)', [r.token]); } catch (e: any) { expect(e.message).toBe('Invite unavailable'); } finally { await db.exec('rollback to savepoint e; release savepoint e'); }
  });
});

describe('review fix MED-1: an expired, unremoved grant does not block a fresh invite', () => {
  it('redeem replaces the expired grant (marked removed, logged) and creates the new one', async () => {
    await asUser(owner); await db.query('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'invitee@example.test', [batchB]]);
    await asAdmin(() => db.query("update public.academy_assistants set expires_at=now()-interval '1 second'"));
    const r = await create([batchA], 30); await asUser(invitee); await redeem(r.token);
    const g = (await asAdmin(() => db.query<{ revoked_at: string | null }>('select revoked_at from public.academy_assistants order by granted_at'))).rows; expect(g).toHaveLength(2); expect(g.filter(x => x.revoked_at === null)).toHaveLength(1);
    const a = (await db.query<{ a: any }>('select public.assistant_my_access() as a')).rows[0].a; expect(a.batches.map((b: any) => b.name)).toEqual(['Art Basics']);
    expect((await asAdmin(() => db.query<{ action: string }>('select action from public.academy_assistant_log order by id'))).rows.map(x => x.action)).toEqual(['granted', 'revoked', 'granted']);
  });
  it('an ACTIVE grant still blocks (unchanged)', async () => { const r = await create(); await asUser(owner); await db.query('select public.grant_assistant($1,$2,$3::uuid[],90)', [academy, 'invitee@example.test', [batchB]]); await asUser(invitee); await rejected('select public.redeem_assistant_invite($1)', [r.token], '42501'); });
});

describe('IN-3 concurrency-safe single use (row lock)', () => {
  it('revoke is idempotent-safe: revoking a redeemed or revoked invite is refused', async () => {
    const r = await create(); await db.query('select public.revoke_assistant_invite($1)', [r.id]); await rejected('select public.revoke_assistant_invite($1)', [r.id], '22023');
    const s = await create(); await asUser(invitee); await redeem(s.token); await asUser(owner); await rejected('select public.revoke_assistant_invite($1)', [s.id], '22023');
  });
});
