// S-10 (CP-J2): Proposed -> no reply -> Expired; no further action on a closed request. DISPOSABLE in-memory database only.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { blocked } from '../../helpers';
import { academy, as, boot, coach, failure, mk, propose, rows, status } from './support';

let db: PGlite;
beforeAll(async () => { db = await boot(); }, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role'); await db.exec('delete from public.trial_requests'); });
/** Every coach/parent-facing action on one request; returns the list of actions that were NOT refused. */
async function actionsAllowed(rid: string): Promise<string[]> {
  await as(db, coach); const out: string[] = [];
  const tries: [string, string][] = [
    ['accept', `select public.decide_trial_request('${rid}','accepted','')`], ['decline', `select public.decide_trial_request('${rid}','declined','x')`],
    ['waitlist', `select public.decide_trial_request('${rid}','waitlisted','')`], ['propose', `select public.propose_trial_time('${rid}','Fri 4 Dec 5 pm')`],
    ['offer', `select public.offer_trial_seat('${rid}')`], ['reply-yes', `select public.log_seat_reply('${rid}','accepted')`],
    ['reply-no', `select public.log_seat_reply('${rid}','declined')`], ['enrol', `select public.enrol_trial_child('${rid}','Sneha')`]];
  for (const [n, sql] of tries) if ((await failure(db, sql)) === null) out.push(n);
  return out;
}
const set = async (_db: PGlite, rid: string, s: string) => { await db.exec('reset role'); await db.query(`update public.trial_requests set status=$2, proposed_time='Thu 3 Dec 5 pm', seat_offered_at=now(), family_reply='accepted' where id=$1`, [rid, s]); };

describe('S-10 trial lifecycle at database level', () => {
  it('S-10 T6 Declined and Enrolled are closed: every action is refused and the row does not change', async () => {
    for (const s of ['declined', 'enrolled']) {
      const r = await mk(db, `Closed ${s}`); await set(db, r, s);
      expect(await actionsAllowed(r), `actions allowed on ${s}`).toEqual([]); expect((await status(db, r)).status).toBe(s);
    }
  });
  blocked('P41', 'S-10 T7 Expired and Cancelled exist as stored statuses and are closed: every action refused', async () => {
    for (const s of ['expired', 'cancelled']) {
      const r = await mk(db, `Closed ${s}`);
      await db.exec('reset role'); expect(await failure(db, `update public.trial_requests set status='${s}' where id='${r}'`), `status '${s}' is rejected by the table`).toBeNull();
      expect(await actionsAllowed(r), `actions allowed on ${s}`).toEqual([]); expect((await status(db, r)).status).toBe(s);
    }
  }, 'V6');
  blocked('P41', 'S-10 T8 proposing a time moves a Requested request to Proposed', async () => {
    const r = await mk(db, 'Aditya'); expect(await propose(db, r)).toBe(true);
    expect((await status(db, r)).status).toBe('proposed');
  }, 'V6');
  it('S-10 T9 a Proposed request with no reply expires: after the window the coach accept is refused and, after the sweep the app runs on load, the status reads Expired', async () => {
    const r = await mk(db, 'Aditya'); expect(await propose(db, r)).toBe(true);
    await db.exec('reset role');
    const cols = await rows(db, `select column_name from information_schema.columns where table_schema='public' and table_name='trial_requests' and data_type like 'timestamp%'`);
    for (const c of cols) await db.query(`update public.trial_requests set ${c.column_name} = ${c.column_name} - interval '60 days' where id=$1 and ${c.column_name} is not null`, [r]);
    await as(db, coach); expect(await failure(db, `select public.decide_trial_request('${r}','accepted','')`)).not.toBeNull();
    // The refused accept raises, so Postgres rolls back its own lazy expiry; Expired is persisted by the sweep the app runs on load (sweep_trial_requests).
    await as(db, coach); await db.query(`select public.sweep_trial_requests('${academy}')`);
    await db.exec('reset role'); expect((await status(db, r)).status).toBe('expired');
  });
});
