// FB16-S4d (A5 #5, D7; C9): duplicate hints for the owner (never an auto-merge), explicit class claims, "possibly yours", merge with confirmation to both.
// Validates supabase/candidates/202612161040_fb16_duplicates_claims.sql on a DISPOSABLE database. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, stranger, sameNameOwner, unconfirmed, anon, coachB] = [1, 2, 4, 5, 6, 7, 8].map(id);
const [academy, coachSpace, sameName, coachBSpace] = [11, 12, 13, 14].map(id);
const [bClay1, bClay2, bChess, bMine, bMine2, bOther, bSame] = [31, 32, 33, 34, 35, 36, 37].map(id);
const [stuA, stuB] = [21, 22].map(id);
let db: PGlite;
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const err = async (sql: string, params: unknown[] = []) => { await db.exec('savepoint s'); try { await db.query(sql, params); await db.exec('release savepoint s'); return ''; } catch (e) { await db.exec('rollback to savepoint s; release savepoint s'); return (e as Error).message; } };
const one = async <T = Record<string, unknown>>(sql: string, params: unknown[] = []) => (await db.query<T>(sql, params)).rows[0];
const hints = async (u: string, a = academy) => { await as(u); const r = (await one<{ r: { kind: string; a: string | null; b: string; score: number; claim_id: string | null }[] }>(`select public.duplicate_hints($1) r`, [a])).r; await db.exec('reset role'); return r; };
const session = (batch: string, ts: string) => db.query(`insert into public.class_sessions(academy_id,batch_id,starts_at,ends_at) select academy_id,id,$2::timestamptz,$2::timestamptz+interval '1 hour' from public.batches where id=$1`, [batch, ts]);

beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of ['202611270022_verified_email_gate', '202611300079_staff_assistant_attendance', '202612051510_staff_roles_matrix', '202612161010_fb16_spaces', '202612161020_fb16_links_invites']) await db.exec(readFileSync(`supabase/candidates/${f}.sql`, 'utf8'));
  await db.exec(`alter table public.batches add column if not exists capacity integer check (capacity is null or capacity between 1 and 500); alter table public.batches add column if not exists instructor text not null default ''`);
  await db.exec(readFileSync('supabase/candidates/202612161040_fb16_duplicates_claims.sql', 'utf8'));
  await db.exec('reset role');
  for (const [u, e, c, a] of [[owner, 'o@example.test', true, false], [coach, 'c@example.test', true, false], [stranger, 's@example.test', true, false], [sameNameOwner, 'x@example.test', true, false], [unconfirmed, 'u@example.test', false, false], [anon, 'a@example.test', true, true], [coachB, 'cb@example.test', true, false]] as const)
    await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,$3,$4)', [u, e, c ? new Date().toISOString() : null, a]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Academy'),($3,$4,'Meera Own Space'),($5,$6,'Fictional Academy'),($7,$8,'Other Own Space')`, [academy, owner, coachSpace, coach, sameName, sameNameOwner, coachBSpace, coachB]);
  await db.query(`insert into public.batches(id,academy_id,name,room,capacity,instructor) values
    ($1,$7,'Fictional Clay Class','Hall A',10,'Meera'),($2,$7,'fictional clay batch!','Hall A',12,'Meera'),($3,$7,'Fictional Chess','Hall B',10,''),
    ($4,$8,'Fictional Clay','Hall A',8,'Meera'),($5,$8,'Fictional Painting','Studio',6,'Meera'),($6,$9,'Fictional Clay','Hall A',8,'Meera'),($10,$11,'Fictional Clay','Hall A',8,'Tara')`,
    [bClay1, bClay2, bChess, bMine, bMine2, bOther, academy, coachSpace, sameName, bSame, coachBSpace]);
  await db.query(`insert into public.students(id,academy_id,name,age_years) values ($1,$3,'Fictional Tara',9),($2,$3,'Fictional Ravi',10)`, [stuA, stuB, academy]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,current_date-5),($1,$4,$3,current_date-5),($1,$4,$5,current_date-5)`, [academy, stuA, bClay2, stuB, bClay1]);
  // Weekly Mon 16:00 and Mon 16:10 (local) for the two clay classes; chess on Tue.
  await session(bClay1, '2026-12-14T10:30:00Z'); await session(bClay2, '2026-12-14T10:40:00Z'); await session(bChess, '2026-12-15T10:30:00Z'); await session(bMine, '2026-12-14T10:35:00Z');
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional Unconfirmed Space')`, [id(15), unconfirmed]);
  await as(owner);
  await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, bClay2]);
  await as(sameNameOwner);
  await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [sameName, bOther]);
  await db.exec('reset role');
}, 60_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });

describe('pure helpers', () => {
  it('normalizes names and scores a pair', async () => {
    expect((await one<{ n: string }>(`select coach_private.fb16_norm('  The Fictional CLAY, Class! ') n`)).n).toBe('fictional clay');
    const s = async (sched: boolean, ra: string, rb: string, ta: string, tb: string, na = 'Clay', nb = 'clay class') => (await one<{ s: number }>(`select coach_private.fb16_dup_score($1,$2,$3,$4,$5,$6,$7) s`, [na, nb, sched, ra, rb, ta, tb])).s;
    expect(await s(true, 'Hall A', 'hall a', 'Meera', 'meera')).toBe(6); expect(await s(false, 'Hall A', 'Hall B', '', '')).toBe(2);
    expect(await s(false, '', '', '', '', '', '')).toBe(0); // empty names never match
  });
});

describe('duplicate_hints (owner only, never merges)', () => {
  it('flags the same class (name, time within 15 minutes, room) and not a different one', async () => {
    const r = await hints(owner);
    const pair = r.find(x => x.kind === 'within' && [x.a, x.b].sort().join() === [bClay1, bClay2].sort().join());
    expect(pair?.score).toBeGreaterThanOrEqual(3);
    expect(r.some(x => x.a === bChess || x.b === bChess)).toBe(false);
  });
  it('is only a hint: nothing is changed by reading it', async () => {
    await hints(owner);
    expect(Number((await one(`select count(*)::int c from public.batches where academy_id=$1 and (archived_at is not null or merged_into is not null)`, [academy])).c)).toBe(0);
  });
  it('a start 20 minutes apart no longer counts as the same time', async () => {
    await db.query(`update public.class_sessions set starts_at='2026-12-14T10:50:00Z', ends_at='2026-12-14T11:50:00Z' where batch_id=$1`, [bClay2]);
    const p = (await hints(owner)).find(x => x.kind === 'within' && (x.a === bClay1 || x.b === bClay1));
    expect(p?.score ?? 0).toBeLessThan(5); // name 2 + room 1 + teacher 1 = 4 at most without the time
    expect(p?.score).toBe(4);
  });
  it('refuses a coach, stranger, other owner, unconfirmed, anonymous and the anon role', async () => {
    for (const u of [coach, stranger, sameNameOwner, unconfirmed, anon]) { await as(u); expect(await err(`select public.duplicate_hints($1)`, [academy])).toMatch(/Not available/); }
    await db.exec('reset role; set role anon'); expect(await err(`select public.duplicate_hints($1)`, [academy])).toMatch(/permission denied/i);
  });
});

describe('claim_class (explicit act, by academy id, linked coach only)', () => {
  it('a linked coach may claim their own class for that academy; the owner then sees it as possibly yours with four fields', async () => {
    await as(coach); const cid = (await one<{ r: string }>(`select public.claim_class($1,$2) r`, [bMine, academy])).r;
    await as(owner); const rows = (await one<{ r: Record<string, unknown>[] }>(`select public.possible_claims($1) r`, [academy])).r;
    expect(rows).toHaveLength(1); expect(rows[0].claim_id).toBe(cid);
    expect(Object.keys(rows[0]).sort()).toEqual(['claim_id', 'name', 'schedule', 'seats', 'venue']);
    expect(rows[0]).toMatchObject({ name: 'Fictional Clay', venue: 'Hall A', seats: 8 }); expect(rows[0].schedule).toEqual(['Mon 16:05']);
    expect(JSON.stringify(rows)).not.toMatch(/Tara|Ravi|Meera/); // no child or coach personal data
  });
  it('refused without an active link, for a class that is not in the own space, into the own space, and for unconfirmed or anonymous callers', async () => {
    await as(coachB); expect(await err(`select public.claim_class($1,$2)`, [bOther, academy])).toMatch(/Not available/); // not linked
    await as(coach);
    expect(await err(`select public.claim_class($1,$2)`, [bClay1, academy])).toMatch(/Not available/); // not own space
    expect(await err(`select public.claim_class($1,$2)`, [bMine, coachSpace])).toMatch(/Not available/); // own space
    expect(await err(`select public.claim_class($1,$2)`, [bMine, coachBSpace])).toMatch(/Not available/); // not linked to that academy
    for (const u of [unconfirmed, anon, stranger]) { await as(u); expect(await err(`select public.claim_class($1,$2)`, [bMine, academy])).toMatch(/Not available/); }
    await db.exec('reset role; set role anon'); expect(await err(`select public.claim_class($1,$2)`, [bMine, academy])).toMatch(/permission denied/i);
  });
  it('an unlinked owner with the SAME academy name sees nothing; never matched by name', async () => {
    await as(coach); await db.query(`select public.claim_class($1,$2)`, [bMine, academy]);
    await as(sameNameOwner); const r = (await one<{ r: unknown[] }>(`select public.possible_claims($1) r`, [sameName])).r;
    expect(r).toEqual([]); expect(await err(`select public.possible_claims($1)`, [academy])).toMatch(/Not available/);
    expect(await err(`select public.claim_class($1,$2)`, [bMine, sameName])).toMatch(/Not available/);
    expect(Number((await one(`select count(*)::int c from public.class_claims`)).c)).toBe(0); // RLS: the owner reads no claim rows directly
  });
  it('a claim after the link ends no longer shows, a double claim is refused, and the coach can withdraw', async () => {
    await as(coach); const cid = (await one<{ r: string }>(`select public.claim_class($1,$2) r`, [bMine, academy])).r;
    expect(await err(`select public.claim_class($1,$2)`, [bMine, academy])).toMatch(/Already claimed/);
    await as(stranger); expect(await err(`select public.withdraw_claim($1)`, [cid])).toMatch(/Not available/);
    await as(owner); const link = (await one<{ id: string }>(`select id from public.academy_links where academy_id=$1 and coach_user_id=$2 and status='active'`, [academy, coach])).id;
    await db.query(`select public.end_academy_link($1)`, [link]);
    expect((await one<{ r: unknown[] }>(`select public.possible_claims($1) r`, [academy])).r).toEqual([]);
  });
  it('the owner confirms or dismisses; nobody else can', async () => {
    await as(coach); const cid = (await one<{ r: string }>(`select public.claim_class($1,$2) r`, [bMine, academy])).r;
    for (const u of [coach, stranger, sameNameOwner, unconfirmed, anon]) { await as(u); expect(await err(`select public.decide_claim($1,true)`, [cid])).toMatch(/Not available/); }
    await as(owner); expect((await one<{ r: string }>(`select public.decide_claim($1,false) r`, [cid])).r).toBe('dismissed');
    expect(await err(`select public.decide_claim($1,true)`, [cid])).toMatch(/Not available/);
  });
});

describe('merge_batches (non-destructive; confirmation to both)', () => {
  it('inside one academy the owner merges: dropped class archived with a pointer, students and coach follow, nothing deleted', async () => {
    const before = Number((await one(`select count(*)::int c from public.enrolments where academy_id=$1`, [academy])).c);
    await as(owner); await db.query(`select public.merge_batches($1,$2)`, [bClay1, bClay2]); await db.exec('reset role');
    const d = await one<{ archived_at: string | null; merged_into: string }>(`select archived_at, merged_into from public.batches where id=$1`, [bClay2]);
    expect(d.merged_into).toBe(bClay1); expect(d.archived_at).not.toBeNull();
    expect(Number((await one(`select count(*)::int c from public.enrolments where academy_id=$1`, [academy])).c)).toBeGreaterThanOrEqual(before); // history kept
    expect((await one(`select count(*)::int c from public.enrolments where batch_id=$1 and student_id=$2 and ends_on is null`, [bClay1, stuA])).c).toBe(1);
    expect((await one<{ b: string[] }>(`select batch_ids b from public.academy_staff where user_id=$1 and revoked_at is null`, [coach])).b).toEqual([bClay1]);
    expect(Number((await one(`select count(*)::int c from public.class_sessions where batch_id=$1`, [bClay2])).c)).toBe(1); // sessions stay
  });
  it('is refused for a coach, stranger, other owner, unconfirmed, anonymous, the same class twice, another academy or an archived class', async () => {
    for (const u of [coach, stranger, sameNameOwner, unconfirmed, anon]) { await as(u); expect(await err(`select public.merge_batches($1,$2)`, [bClay1, bClay2])).toMatch(/Not available/); }
    await as(owner);
    expect(await err(`select public.merge_batches($1,$1)`, [bClay1])).toMatch(/Not available/);
    expect(await err(`select public.merge_batches($1,$2)`, [bClay1, bOther])).toMatch(/Not available/);
    await db.query(`select public.merge_batches($1,$2)`, [bClay1, bClay2]);
    expect(await err(`select public.merge_batches($1,$2)`, [bClay1, bClay2])).toMatch(/Not available/);
    await db.exec('reset role; set role anon'); expect(await err(`select public.merge_batches($1,$2)`, [bClay1, bClay2])).toMatch(/permission denied/i);
  });
  it('confirm_merge re-checks both classes at confirm time: kept class archived, or the coach class already archived, means nothing is applied (P232 review)', async () => {
    await as(coach); const cid = (await one<{ r: string }>(`select public.claim_class($1,$2) r`, [bMine, academy])).r;
    await as(owner); const mid = (await one<{ r: string }>(`select public.merge_batches($1,$2,$3) r`, [bClay1, bMine, cid])).r; await db.exec('reset role');
    await db.query(`update public.batches set archived_at = now() where id=$1`, [bClay1]);
    await as(coach); expect(await err(`select public.confirm_merge($1)`, [mid])).toMatch(/Not available/);
    await db.exec('reset role'); expect((await one(`select merged_into from public.batches where id=$1`, [bMine])).merged_into).toBeNull();
    await db.query(`update public.batches set archived_at = null where id=$1`, [bClay1]); await db.query(`update public.batches set archived_at = now() where id=$1`, [bMine]);
    await as(coach); expect(await err(`select public.confirm_merge($1)`, [mid])).toMatch(/Not available/);
  });
  it('confirm_merge requires the caller to still OWN the coach class: after ownership moves away the confirm is refused (guards the owns_academy clause)', async () => {
    await as(coach); const cid = (await one<{ r: string }>(`select public.claim_class($1,$2) r`, [bMine, academy])).r;
    await as(owner); const mid = (await one<{ r: string }>(`select public.merge_batches($1,$2,$3) r`, [bClay1, bMine, cid])).r; await db.exec('reset role');
    await db.query(`update public.academies set owner_id=$1 where id=$2`, [stranger, coachSpace]);
    await as(coach); expect(await err(`select public.confirm_merge($1)`, [mid])).toMatch(/Not available/);
    await db.exec('reset role'); expect((await one(`select merged_into from public.batches where id=$1`, [bMine])).merged_into).toBeNull();
  });
  it('a claimed coach class: the owner proposes, nothing changes until the coach confirms, then it is archived with a pointer and no child data crosses', async () => {
    await as(coach); const cid = (await one<{ r: string }>(`select public.claim_class($1,$2) r`, [bMine, academy])).r;
    await as(owner); const mid = (await one<{ r: string }>(`select public.merge_batches($1,$2,$3) r`, [bClay1, bMine, cid])).r;
    await db.exec('reset role'); expect((await one(`select archived_at from public.batches where id=$1`, [bMine])).archived_at).toBeNull();
    await as(owner); expect(await err(`select public.confirm_merge($1)`, [mid])).toMatch(/Not available/); // the owner cannot confirm for the coach
    for (const u of [stranger, coachB, unconfirmed, anon]) { await as(u); expect(await err(`select public.confirm_merge($1)`, [mid])).toMatch(/Not available/); }
    await as(coach); expect((await one<{ r: string }>(`select public.confirm_merge($1) r`, [mid])).r).toBe('applied');
    await db.exec('reset role');
    expect(await one(`select merged_into, archived_at is not null as arch from public.batches where id=$1`, [bMine])).toEqual({ merged_into: bClay1, arch: true });
    expect((await one(`select status from public.class_claims where id=$1`, [cid])).status).toBe('merged');
    expect(Number((await one(`select count(*)::int c from public.enrolments where batch_id=$1`, [bMine])).c)).toBe(0);
    expect(Number((await one(`select count(*)::int c from public.students where academy_id=$1`, [coachSpace])).c)).toBe(0);
  });
  it('a coach who withdraws the claim cancels the pending merge; the merge is also seen only by its two sides', async () => {
    await as(coach); const cid = (await one<{ r: string }>(`select public.claim_class($1,$2) r`, [bMine, academy])).r;
    await as(owner); const mid = (await one<{ r: string }>(`select public.merge_batches($1,$2,$3) r`, [bClay1, bMine, cid])).r;
    await as(stranger); expect(Number((await one(`select count(*)::int c from public.class_merges`)).c)).toBe(0);
    await as(coach); expect(Number((await one(`select count(*)::int c from public.class_merges`)).c)).toBe(1);
    await db.query(`select public.withdraw_claim($1)`, [cid]); await db.exec('reset role');
    expect((await one(`select status from public.class_merges where id=$1`, [mid])).status).toBe('cancelled');
    await as(coach); expect(await err(`select public.confirm_merge($1)`, [mid])).toMatch(/Not available/);
  });
  it('a claim merge needs the claim to be for that academy and that class', async () => {
    await as(coach); const cid = (await one<{ r: string }>(`select public.claim_class($1,$2) r`, [bMine, academy])).r;
    await as(sameNameOwner); expect(await err(`select public.merge_batches($1,$2,$3)`, [bSame, bMine, cid])).toMatch(/Not available/);
    await as(owner); expect(await err(`select public.merge_batches($1,$2,$3)`, [bClay1, bMine2, cid])).toMatch(/Not available/);
  });
});

describe('claimed classes also appear as duplicate hints (for the owner, without the coach class id)', () => {
  it('scores a claimed class against academy classes and hides the coach batch id', async () => {
    await as(coach); await db.query(`select public.claim_class($1,$2)`, [bMine, academy]); await db.exec('reset role');
    const h = (await hints(owner)).filter(x => x.kind === 'claim');
    expect(h.length).toBeGreaterThan(0); expect(h.every(x => x.a === null && x.claim_id)).toBe(true); expect(h.some(x => x.b === bClay1 && x.score >= 3)).toBe(true);
  });
});

describe('QA #610 follow-ups: a claim never outlives the link, guards pinned', () => {
  const endLink = async (a = academy) => { await as(owner); const l = (await one<{ id: string }>(`select id from public.academy_links where academy_id=$1 and coach_user_id=$2 and status='active'`, [a, coach])).id; await db.query(`select public.end_academy_link($1)`, [l]); await db.exec('reset role'); };
  it('after the link ends the claim is dismissed, its pending merge cancelled, and the coach class name no longer reaches hints', async () => {
    await as(coach); const cid = (await one<{ r: string }>(`select public.claim_class($1,$2) r`, [bMine, academy])).r;
    await as(owner); const mid = (await one<{ r: string }>(`select public.merge_batches($1,$2,$3) r`, [bClay1, bMine, cid])).r; await db.exec('reset role');
    await endLink();
    expect((await one(`select status from public.class_claims where id=$1`, [cid])).status).toBe('dismissed');
    expect((await one(`select status from public.class_merges where id=$1`, [mid])).status).toBe('cancelled');
    expect((await hints(owner)).filter(x => x.kind === 'claim')).toEqual([]);
    await as(coach); expect(await err(`select public.confirm_merge($1)`, [mid])).toMatch(/Not available/);
  });
  it('even if the claim row is still open (defence in depth), hints, merge and confirm refuse while the link is not active', async () => {
    await as(coach); const cid = (await one<{ r: string }>(`select public.claim_class($1,$2) r`, [bMine, academy])).r;
    await as(owner); const mid = (await one<{ r: string }>(`select public.merge_batches($1,$2,$3) r`, [bClay1, bMine, cid])).r; await db.exec('reset role');
    await db.exec('alter table public.academy_links disable trigger user'); await endLink(); await db.exec('alter table public.academy_links enable trigger user');
    await db.query(`update public.class_claims set status='claimed' where id=$1`, [cid]); await db.query(`update public.class_merges set status='pending' where id=$1`, [mid]);
    expect((await hints(owner)).filter(x => x.kind === 'claim')).toEqual([]);
    await as(owner); expect(await err(`select public.merge_batches($1,$2,$3)`, [bClay1, bMine, cid])).toMatch(/Not available|duplicate|unique/i);
    await db.exec('reset role'); await db.query(`update public.class_merges set status='cancelled' where id=$1`, [mid]);
    await as(owner); expect(await err(`select public.merge_batches($1,$2,$3)`, [bClay1, bMine, cid])).toMatch(/Not available/);
    await db.exec('reset role'); await db.query(`update public.class_merges set status='pending' where id=$1`, [mid]);
    await as(coach); expect(await err(`select public.confirm_merge($1)`, [mid])).toMatch(/Not available/);
  });
  it('an owner of academy X cannot open a merge on a class claimed for academy Y', async () => {
    await as(coach); const cy = (await one<{ r: string }>(`select public.claim_class($1,$2) r`, [bMine, sameName])).r;
    await as(owner); expect(await err(`select public.merge_batches($1,$2,$3)`, [bClay1, bMine, cy])).toMatch(/Not available/);
  });
  it('a coach cannot tag another academy class by id for an academy they are linked to', async () => {
    await as(coach); expect(await err(`select public.claim_class($1,$2)`, [bClay1, sameName])).toMatch(/Not available/);
    expect(await err(`select public.claim_class($1,$2)`, [bOther, academy])).toMatch(/Not available/);
  });
  it('an unconfirmed owner of an academy gets nothing from hints or possible claims', async () => {
    await as(unconfirmed); expect(await err(`select public.duplicate_hints($1)`, [id(15)])).toMatch(/Not available/); expect(await err(`select public.possible_claims($1)`, [id(15)])).toMatch(/Not available/);
  });
  it('hints skip pairs that share no name, room or teacher before any schedule work (large academies)', async () => {
    const r = await hints(owner); expect(r.every(x => x.score >= 3)).toBe(true);
    for (let i = 0; i < 40; i++) await db.query(`insert into public.batches(academy_id,name,room,instructor) values ($1,$2,$3,'')`, [academy, `Fictional Unique ${i}`, `Room ${i}`]);
    expect((await hints(owner)).length).toBe(r.length);
  });
});
