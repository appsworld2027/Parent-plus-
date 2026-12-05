// S-14 (CP-G4, R-G5, R-G6): an approved update for an unconnected family is Held up to 30 days, delivered on connect, expired after, never delivered after disconnect.
// DISPOSABLE in-memory database only. "Held" is the existing handoff waiting for a parent link (state awaiting_parent_link); "day 0" is its reviewed_at.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { blocked } from '../../helpers';
import { academy, as, boot, claim, coach, count, id, issue, parent, queueUpdate, review, rival, seed, ria, session, note } from './support';

let db: PGlite;
beforeAll(async () => { db = await boot(); }, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('begin'); await seed(db); });
afterEach(async () => { await db.exec('rollback; reset role'); });
const age = async (handoff: string, interval: string) => { await db.exec('reset role'); await db.query(`update public.parent_feedback_handoffs set reviewed_at = now() - $2::interval where id=$1`, [handoff, interval]); };
const feed = async () => { await as(db, parent); return (await db.query<{ id: string }>('select id from public.parent_feedback_feed order by reviewed_at')).rows.map(r => r.id); };
const connect = async () => { const code = await issue(db); await as(db, parent); const request = await claim(db, code); const link = await review(db, request, true); return { request, link: link as string }; };
const stateOf = async (h: string) => { await db.exec('reset role'); return (await db.query<{ state: string }>('select state from public.parent_feedback_handoffs where id=$1', [h])).rows[0].state; };

describe('S-14 held updates', () => {
  it('S-14 T12 connecting on day 29 delivers the held update; at 29d 23h 59m it still delivers', async () => {
    for (const age_ of ['29 days', '29 days 23 hours 59 minutes']) {
      await db.exec('savepoint day'); const h = await queueUpdate(db, id(900 + age_.length)); await age(h, age_);
      await connect(); expect(await feed(), `feed after connecting with an update aged ${age_}`).toEqual([h]); expect(await stateOf(h)).toBe('available_to_parent');
      await db.exec('rollback to savepoint day; release savepoint day');
    }
  });
  blocked('P43', 'S-14 T13 connecting on day 31 delivers nothing: the held update is Expired and the parent sees no update', async () => {
    const h = await queueUpdate(db); await age(h, '31 days'); await connect();
    expect(await feed(), 'update older than 30 days was delivered').toEqual([]); expect(await stateOf(h)).toBe('expired');
  }, 'V3');
  blocked('P43', 'S-14 T14 boundary: an update held 30 days and 1 minute is not delivered', async () => {
    const h = await queueUpdate(db); await age(h, '30 days 1 minute'); await connect();
    expect(await feed(), 'update held for 30d 1m was delivered').toEqual([]); expect(await stateOf(h)).toBe('expired');
  }, 'V3');
  it('S-14 T15 after disconnect nothing is delivered: the parent loses the feed and the connection at once and the update is cancelled', async () => {
    const h = await queueUpdate(db); const { link } = await connect(); expect(await feed()).toEqual([h]);
    await as(db, coach); await db.query('select public.disconnect_parent_link($1)', [link]);
    expect(await feed()).toEqual([]); expect(await count(db, 'select * from public.get_parent_coach_connections()')).toBe(0); expect(await stateOf(h)).toBe('cancelled');
  });
  it('S-14 T16 disconnect then reconnect: the old update does not revive, only an update approved after the reconnect invite is delivered', async () => {
    const old = await queueUpdate(db); const { link } = await connect(); await as(db, coach); await db.query('select public.disconnect_parent_link($1)', [link]);
    const fresh = await queueUpdate(db, id(902)); expect(fresh).not.toBe(old);
    await connect(); expect(await feed()).toEqual([fresh]); expect(await stateOf(old)).toBe('cancelled');
  });
  it('S-14 T17 two held updates are both kept and delivered in the order they were approved (oldest first)', async () => {
    const first = await queueUpdate(db); await db.exec('reset role');
    await db.query("insert into public.observations(id,academy_id,batch_id,session_id,author_id,note,status,revision,recorded_at) values($1,$2,(select batch_id from public.observations where id=$3),$4,$5,'Second approved update','recorded',1,now())", [id(52), academy, note, session, coach]);
    await db.query('insert into public.observation_recipients(academy_id,observation_id,batch_id,student_id) select academy_id,$1,batch_id,student_id from public.observation_recipients where observation_id=$2', [id(52), note]);
    await as(db, coach); const second = (await db.query<{ id: string }>('select public.queue_parent_feedback($1,$2,1,$3,$4::uuid[],$5::uuid[]) as id', [academy, id(52), id(903), [ria], []])).rows[0].id;
    await age(first, '5 days'); await age(second, '2 days'); await connect();
    expect(await feed()).toEqual([first, second]);
  });
  it('S-14 T18 a held update is invisible to the family before approval and to another academy: no row is readable by the parent or by a rival coach', async () => {
    await queueUpdate(db); await issue(db); await as(db, parent);
    expect(await count(db, 'select * from public.parent_feedback_handoffs')).toBe(0); expect(await count(db, 'select * from public.parent_feedback_feed')).toBe(0);
    await as(db, rival); expect(await count(db, 'select * from public.parent_feedback_handoffs')).toBe(0);
  });
  it('S-14 T19 the coach sees held updates only for their own unconnected children: one held update for one family', async () => {
    await queueUpdate(db); await as(db, coach);
    const r = (await db.query<{ updates: number; families: number }>("select count(*)::int updates, count(distinct student_id)::int families from public.parent_feedback_handoffs where state='awaiting_parent_link'")).rows[0];
    expect(r).toEqual({ updates: 1, families: 1 });
  });
});
