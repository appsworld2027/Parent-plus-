// QA #447 ADD for L1 (M1 lifecycle; requirements 3.10, 3.11 via CoachContext.behaviour): behaviourFromPrefs, markCelebrated,
// markSeen and loadFirstTaughtAt in src/experience/service.ts. Validates candidate 1800 and the V4 class_sessions RLS on a
// DISPOSABLE in-memory database only. Fictional data only.
import { readFileSync } from 'node:fs';
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { supabaseDatabase } from '../support/supabaseDatabase';
import { behaviourFromPrefs, loadFirstTaughtAt, markCelebrated, markSeen } from '../../src/experience/service';
import { loadPersona } from '../../src/persona';
import { actAs, pgliteClient, uid } from './persona-pglite';

const [owner, other] = [1, 2].map(uid);
const [academy, academy2] = [11, 12].map(uid);
const [batchA, batchB] = [21, 22].map(uid);
let db: PGlite;
let client: ReturnType<typeof pgliteClient>;
const NOW = new Date('2026-12-14T09:00:00.000Z');

beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync('supabase/candidates/202612131800_coach_persona.sql', 'utf8'));
  await db.exec('reset role');
  await db.query('insert into auth.users(id) values ($1),($2)', [owner, other]);
  await db.query('insert into public.academies(id, owner_id, name) values ($1,$2,$3),($4,$5,$6)', [academy, owner, 'Ananya Art', academy2, other, 'Other Studio']);
  await db.query(`insert into public.batches(id, academy_id, name) values ($1,$2,'Little Strokes'),($3,$4,'Other batch')`, [batchA, academy, batchB, academy2]);
  client = pgliteClient(db);
}, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('reset role; rollback'); });

const addSession = (a: string, b: string, start: string, status = 'scheduled') =>
  db.query(`insert into public.class_sessions(academy_id, batch_id, starts_at, ends_at, status) values ($1,$2,$3::timestamptz,$3::timestamptz + interval '45 minutes',$4)`, [a, b, start, status]);

describe('behaviourFromPrefs', () => {
  it('reads dismissals plus celebratedAt and lastSeenAt', () => {
    expect(behaviourFromPrefs({ dismissed: [{ card: 'tryThis', until: '2026-12-20T00:00:00.000Z' }], celebratedAt: '2026-12-01T10:00:00.000Z', lastSeenAt: '2026-12-13T08:00:00.000Z' }, NOW))
      .toEqual({ dismissed: [{ card: 'tryThis', until: '2026-12-20T00:00:00.000Z' }], celebratedAt: '2026-12-01T10:00:00.000Z', lastSeenAt: '2026-12-13T08:00:00.000Z' });
  });
  it('leaves out missing or malformed times (fail safe) and handles empty prefs', () => {
    expect(behaviourFromPrefs({ celebratedAt: 'soon', lastSeenAt: 7 }, NOW)).toEqual({ dismissed: [] });
    expect(behaviourFromPrefs({ lastSeenAt: '2026-12-13T08:00:00.000Z' + 'x'.repeat(20) }, NOW)).toEqual({ dismissed: [] });
    expect(behaviourFromPrefs(null, NOW)).toEqual({ dismissed: [] });
  });
});

describe('behaviourFromPrefs drops stamps that do not parse (P126 follow-up)', () => {
  it('an unreadable lastSeenAt or celebratedAt is left out, so "returning" still works from a fresh markSeen', () => {
    expect(behaviourFromPrefs({ celebratedAt: '2026-12-14T09:00<script>', lastSeenAt: '9999-99-99T99:99' }, NOW)).toEqual({ dismissed: [] });
    expect(behaviourFromPrefs({ lastSeenAt: '2026-02-30T09:00:00Z' }, NOW)).toEqual({ dismissed: [] });
  });
  it('dismissals with an impossible until are dropped (the card shows)', () => {
    expect(behaviourFromPrefs({ dismissed: [{ card: 'tryThis', until: '2027-02-30T09:00:00Z' }, { card: 'page', until: '2026-12-20T09:00:00.000Z' }] }, NOW))
      .toEqual({ dismissed: [{ card: 'page', until: '2026-12-20T09:00:00.000Z' }] });
  });
});

describe('markCelebrated and markSeen', () => {
  it('store the time, keep the other prefs, and read back through loadPersona', async () => {
    await actAs(db, owner);
    expect(await markCelebrated(client, NOW)).toEqual({ ok: true });
    expect(await markSeen(client, new Date('2026-12-14T10:00:00.000Z'))).toEqual({ ok: true });
    const r = await loadPersona(client, owner);
    expect(behaviourFromPrefs(r.prefs, NOW)).toEqual({ dismissed: [], celebratedAt: '2026-12-14T09:00:00.000Z', lastSeenAt: '2026-12-14T10:00:00.000Z' });
  });
  it('fail safe: a failed save returns ok:false and never throws', async () => {
    const broken = { rpc: async () => { throw new Error('offline'); } };
    expect(await markSeen(broken, NOW)).toEqual({ ok: false });
    expect(await markCelebrated({ rpc: async () => ({ data: null, error: { message: 'x' } }) }, NOW)).toEqual({ ok: false });
    expect(await markSeen(broken, new Date('invalid'))).toEqual({ ok: false });
  });
});

describe('loadFirstTaughtAt', () => {
  it('returns the earliest non-cancelled class end that is not in the future', async () => {
    await addSession(academy, batchA, '2026-12-01T10:00:00Z', 'cancelled');
    await addSession(academy, batchA, '2026-12-03T10:00:00Z', 'completed');
    await addSession(academy, batchA, '2026-12-05T10:00:00Z');
    await addSession(academy, batchA, '2026-12-20T10:00:00Z');
    await actAs(db, owner);
    expect(await loadFirstTaughtAt(client, academy, NOW)).toEqual({ ok: true, firstTaughtAt: '2026-12-03T10:45:00.000Z' });
  });
  it('is null before the first class has ended (new coach)', async () => {
    await addSession(academy, batchA, '2026-12-20T10:00:00Z');
    await actAs(db, owner);
    expect(await loadFirstTaughtAt(client, academy, NOW)).toEqual({ ok: true, firstTaughtAt: null });
  });
  it('is owner-scoped: another coach reads null for my academy; anon gets ok:false', async () => {
    await addSession(academy, batchA, '2026-12-03T10:00:00Z');
    await actAs(db, other);
    expect(await loadFirstTaughtAt(client, academy, NOW)).toEqual({ ok: true, firstTaughtAt: null });
    await actAs(db, null);
    expect(await loadFirstTaughtAt(client, academy, NOW)).toMatchObject({ ok: false, firstTaughtAt: null });
  });
  it('reads exactly one row with the right filters', async () => {
    const calls: unknown[][] = [];
    const spy = { from: (t: string) => { const b: Record<string, unknown> = {}; for (const m of ['select', 'eq', 'neq', 'lte', 'order', 'limit']) b[m] = (...a: unknown[]) => { calls.push([m, ...a]); return b; };
      b.then = (res: (r: unknown) => unknown) => { calls.unshift(['from', t]); return Promise.resolve({ data: [], error: null }).then(res); }; return b; } };
    await loadFirstTaughtAt(spy, academy, NOW);
    expect(calls).toEqual([['from', 'class_sessions'], ['select', 'ends_at'], ['eq', 'academy_id', academy], ['neq', 'status', 'cancelled'], ['lte', 'ends_at', NOW.toISOString()], ['order', 'ends_at', { ascending: true }], ['limit', 1]]);
  });
});
