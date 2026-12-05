// S-09 (CP-J2, R-J2, D-07): Accept holds one seat for 48 hours; two accepts for the last seat -> second refused and offered another time; expiry returns the seat.
// DISPOSABLE in-memory database only. Fixture: batch "Weekend Makers" capacity 8 with 7 enrolled; two trial requests (Aditya, Ishita).
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { blocked } from '../../helpers';
import { accept, ageAccept, as, boot, batch, coach, failure, fillBatch, mk, otherCoach, propose, rows, status } from './support';

let db: PGlite;
const HOLD = 48 * 60;
beforeAll(async () => { db = await boot(); }, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role'); await db.exec('delete from public.trial_requests'); });
async function two() { const a = await mk(db, 'Aditya'); const b = await mk(db, 'Ishita'); await propose(db, a); await propose(db, b); return { a, b }; }

describe('S-09 48 hour seat hold', () => {
  blocked('P41', 'S-09 T1 second accept for the last seat is refused with "The last place is taken. Propose another time."', async () => {
    await fillBatch(db, batch, 8, 7); const { a, b } = await two();
    expect(await accept(db, a)).toBe(true); expect((await status(db, a)).status).toBe('accepted');
    await as(db, coach);
    expect(await failure(db, `select public.decide_trial_request('${b}','accepted','')`)).toContain('The last place is taken. Propose another time.');
    expect((await status(db, b)).status).toBe('proposed'); // pack 08: a request with a proposed time is Proposed, and accept needs one
  }, 'V6');
  it('S-09 T2 hold lasts 48h: at 47h59m the seat is still held, at 48h01m it returns and the first request is Expired', async () => {
    await fillBatch(db, batch, 8, 7); const { a, b } = await two();
    expect(await accept(db, a)).toBe(true);
    await ageAccept(db, a, HOLD - 1); expect(await accept(db, b)).toBe(false);
    expect((await status(db, a)).status).toBe('accepted');
    await ageAccept(db, a, HOLD + 1); expect(await accept(db, b)).toBe(true);
    expect((await status(db, a)).status).toBe('expired'); expect((await status(db, b)).status).toBe('accepted');
  });
  it('S-09 T3 two accepts in the same instant: exactly one wins the last seat', async () => {
    await fillBatch(db, batch, 8, 7); const { a, b } = await two(); await as(db, coach);
    const results = await Promise.all([failure(db, `select public.decide_trial_request('${a}','accepted','')`), failure(db, `select public.decide_trial_request('${b}','accepted','')`)]);
    expect(results.filter(r => r === null)).toHaveLength(1);
    const held = await rows(db, `select count(*)::int n from public.trial_requests where status='accepted'`); expect(held[0].n).toBe(1);
  });
  it('S-09 T4 coach declines an accepted request: the seat is released at once for the next accept', async () => {
    await fillBatch(db, batch, 8, 7); const { a, b } = await two();
    expect(await accept(db, a)).toBe(true);
    await as(db, coach); expect(await failure(db, `select public.decide_trial_request('${a}','declined','Time not possible')`)).toBeNull();
    expect((await status(db, a)).status).toBe('declined'); expect(await accept(db, b)).toBe(true);
  });
  blocked('P41', 'S-09 T5 accept after the batch is archived is refused and holds nothing', async () => {
    await fillBatch(db, batch, 8, 7); const { a } = await two();
    await db.exec('reset role'); await db.query('update public.batches set archived_at=now() where id=$1', [batch]);
    try { expect(await accept(db, a)).toBe(false); expect((await status(db, a)).status).toBe('proposed'); } // pack 08: Requested -> Proposed on propose
    finally { await db.exec('reset role'); await db.query('update public.batches set archived_at=null where id=$1', [batch]); }
  }, 'V6');
  it('S-09 T6 another academy cannot see or accept the request (hold is private to its academy)', async () => {
    const a = await mk(db, 'Aditya'); await propose(db, a); expect(await accept(db, a)).toBe(true);
    await as(db, otherCoach);
    expect(await rows(db, `select id from public.trial_requests where id='${a}'`)).toHaveLength(0);
    expect(await failure(db, `select public.decide_trial_request('${a}','declined','')`)).toContain('Not available');
    await db.exec('reset role'); expect((await status(db, a)).status).toBe('accepted');
  });
  it('S-09 T7 accepting the same request twice is refused and leaves one accepted request', async () => {
    const a = await mk(db, 'Aditya'); await propose(db, a); expect(await accept(db, a)).toBe(true);
    expect(await accept(db, a)).toBe(false);
    await db.exec('reset role'); expect((await rows(db, `select count(*)::int n from public.trial_requests where status='accepted'`))[0].n).toBe(1);
  });
});
