// S-12 (CP-J4, R-J4): a free seat is offered to the oldest waiting family only; decline or no reply removes them; one offer at a time per batch.
// DISPOSABLE in-memory database only. Fixture: batch "Weekend Makers" capacity 8 and full; waitlist A (Mira, 12 Nov, oldest), B (Veer, 20 Nov), C (Zoya, 25 Nov).
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { blocked } from '../../helpers';
import { as, batch, boot, coach, failure, fillBatch, mk, ok, otherCoach, rows, status } from './support';

let db: PGlite;
const OFFER_WINDOW = 48 * 60;
beforeAll(async () => { db = await boot(); }, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role'); await db.exec('delete from public.trial_requests; delete from public.enrolments; update public.batches set capacity = null'); }); // each test starts with an empty, uncapped batch (no state leak from a full batch)
async function line() {
  const a = await mk(db, 'Mira', { status: 'waitlisted', at: '2026-11-12T09:00:00Z' }); const b = await mk(db, 'Veer', { status: 'waitlisted', at: '2026-11-20T09:00:00Z' }); const c = await mk(db, 'Zoya', { status: 'waitlisted', at: '2026-11-25T09:00:00Z' });
  return { a, b, c };
}
const offer = async (rid: string) => { await as(db, coach); return failure(db, `select public.offer_trial_seat('${rid}')`); };
const ageOffer = async (rid: string, minutes: number) => { await db.exec('reset role'); await db.query(`update public.trial_requests set seat_offered_at = now() - ($2 || ' minutes')::interval, hold_expires_at = hold_expires_at - ($2 || ' minutes')::interval where id=$1`, [rid, String(minutes)]); };

describe('S-12 waitlist offers, oldest first, one at a time', () => {
  it('S-12 T1 the coach cannot offer the seat to B or C while A (oldest) is still waiting', async () => {
    const { a, b, c } = await line(); // no capacity set: a batch without a limit has free seats, only the order rule applies
    expect(await offer(b), 'offer to the second family while the oldest waits').not.toBeNull(); expect(await offer(c)).not.toBeNull();
    expect(await offer(a)).toBeNull();
    expect((await status(db, b)).seat_offered_at).toBeNull();
  });
  it('S-12 T2 only one offer at a time per batch: with A offered, an offer to B is refused', async () => {
    const { a, b } = await line();
    expect(await offer(a)).toBeNull(); expect(await offer(b), 'second open offer in the same batch').not.toBeNull();
    expect((await rows(db, `select count(*)::int n from public.trial_requests where seat_offered_at is not null and family_reply is null`))[0].n).toBe(1);
  });
  it('S-12 T3 no free seat, no offer: a full batch (8 of 8) refuses an offer to the oldest family', async () => {
    await fillBatch(db, batch, 8, 8); const { a } = await line();
    expect(await offer(a)).not.toBeNull(); expect((await status(db, a)).seat_offered_at).toBeNull();
  });
  it('S-12 T4 A declines: A is removed (declined) and B, now the oldest waiting family, can be offered the seat', async () => {
    const { a, b } = await line(); expect(await offer(a)).toBeNull();
    await as(db, coach); expect(await ok(db, `select public.log_seat_reply('${a}','declined')`)).toBe(true);
    expect((await status(db, a)).status).toBe('declined'); expect(await offer(b)).toBeNull(); expect((await status(db, b)).seat_offered_at).not.toBeNull();
  });
  it('S-12 T5 no reply: at 47h59m A still holds the offer; at 48h01m A is removed and B can be offered', async () => {
    await fillBatch(db, batch, 8, 7); const { a, b } = await line(); expect(await offer(a)).toBeNull();
    await ageOffer(a, OFFER_WINDOW - 1); expect(await offer(b)).not.toBeNull();
    await ageOffer(a, OFFER_WINDOW + 1); expect(await offer(b)).toBeNull();
    expect(['removed', 'expired', 'declined']).toContain((await status(db, a)).status);
  });
  it('S-12 T6 a reply after the offer expired is refused', async () => {
    await fillBatch(db, batch, 8, 7); const { a } = await line(); expect(await offer(a)).toBeNull(); await ageOffer(a, OFFER_WINDOW + 1);
    await as(db, coach); expect(await ok(db, `select public.log_seat_reply('${a}','accepted')`)).toBe(false);
    expect((await status(db, a)).family_reply).toBeNull();
  });
  it('S-12 T7 the oldest family already enrolled elsewhere is skipped: B is offered, A cannot be', async () => {
    const { a, b } = await line(); await db.exec('reset role'); await db.query(`update public.trial_requests set status='enrolled' where id=$1`, [a]);
    expect(await offer(a)).not.toBeNull(); expect(await offer(b)).toBeNull();
  });
  it('S-12 T8 another academy cannot offer or read the waitlist', async () => {
    const { a } = await line(); await as(db, otherCoach);
    expect(await rows(db, `select id from public.trial_requests where id='${a}'`)).toHaveLength(0);
    expect(await failure(db, `select public.offer_trial_seat('${a}')`)).toContain('Not available');
    await db.exec('reset role'); expect((await status(db, a)).seat_offered_at).toBeNull();
  });
});
