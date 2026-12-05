// S-13 (CP-G1, CP-G2, R-G3): invite -> parent claims -> coach approves; a wrong-child claim is rejected and nothing becomes visible.
// DISPOSABLE in-memory database only. Fixture: coach Meera (meera@creative.test), student Ria; parent@creative.test owns children Ria and Dev; other@creative.test owns another child also called Ria.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { academy, as, boot, claim, count, coach, devChild, issue, other, otherRiaChild, parent, queueUpdate, refused, review, riaChild, seed } from './support';

let db: PGlite;
beforeAll(async () => { db = await boot(); }, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('begin'); await seed(db); });
afterEach(async () => { await db.exec('rollback; reset role'); });
const visible = async (who: string) => { await as(db, who); return { feed: await count(db, 'select * from public.parent_feedback_feed'), links: await count(db, 'select * from public.get_parent_coach_connections()'), requests: await count(db, 'select * from public.get_parent_connection_requests()') }; };

describe('S-13 invite, claim, approve, wrong child', () => {
  it('S-13 T1 happy path: claim is pending and shows nothing; after coach approval the parent sees exactly one connection (Ria) and the waiting update', async () => {
    await queueUpdate(db); const code = await issue(db);
    await as(db, parent); const request = await claim(db, code);
    expect(await visible(parent)).toEqual({ feed: 0, links: 0, requests: 1 });
    expect((await db.query<{ status: string }>('select status from public.get_parent_connection_requests()')).rows).toEqual([{ status: 'pending' }]);
    await review(db, request, true);
    expect(await visible(parent)).toEqual({ feed: 1, links: 1, requests: 1 });
    expect((await db.query<{ academy_name: string }>('select academy_name from public.get_parent_coach_connections()')).rows).toEqual([{ academy_name: 'The Creative Room' }]);
  });
  it('S-13 T2 the second parent (other@, also has a child called Ria) cannot use the invite meant for parent@: refused, no request, and the invite still works for parent@', async () => {
    const code = await issue(db); await as(db, other);
    await refused(db, 'select public.preview_parent_link($1)', [code], '22023');
    await refused(db, 'select public.claim_parent_link($1,$2)', [code, otherRiaChild], '22023');
    expect(await visible(other)).toEqual({ feed: 0, links: 0, requests: 0 });
    await as(db, coach); expect(await count(db, 'select * from public.get_coach_parent_requests($1)', [academy])).toBe(0);
    await as(db, parent); expect(await claim(db, code)).toBeTruthy();
  });
  it('S-13 T3 the right parent claiming a child that is not in their family is refused (42501) and creates no request', async () => {
    const code = await issue(db); await as(db, parent);
    await refused(db, 'select public.claim_parent_link($1,$2)', [code, otherRiaChild], '42501');
    expect(await visible(parent)).toEqual({ feed: 0, links: 0, requests: 0 });
  });
  it('S-13 T4 wrong child inside the right family (Dev claimed on Ria\'s invite): coach rejects, nothing becomes visible, and an old approval cannot revive it', async () => {
    await queueUpdate(db); const code = await issue(db); await as(db, parent); const request = await claim(db, code, devChild);
    await as(db, coach); expect((await db.query<{ child_name: string }>('select child_name from public.get_coach_parent_requests($1)', [academy])).rows).toEqual([{ child_name: 'Dev' }]);
    expect(await review(db, request, false)).toBeNull();
    expect(await visible(parent)).toEqual({ feed: 0, links: 0, requests: 1 });
    await as(db, coach); await refused(db, 'select public.review_parent_connection_request($1,true)', [request], '22023');
    expect(await visible(parent)).toMatchObject({ feed: 0, links: 0 });
  });
  it('S-13 T5 invite expiry: still valid with 1 minute left, refused 1 second after it ends; the stored life is 48 hours', async () => {
    const code = await issue(db); await db.exec('reset role');
    const life = (await db.query<{ hours: string }>("select extract(epoch from (expires_at - created_at))/3600 as hours from coach_private.parent_link_invites")).rows[0];
    expect(Number(life.hours)).toBe(48);
    await db.exec("update coach_private.parent_link_invites set expires_at = now() + interval '1 minute'"); await as(db, parent);
    expect((await db.query('select public.preview_parent_link($1)', [code])).rows).toHaveLength(1);
    await db.exec('reset role'); await db.exec("update coach_private.parent_link_invites set expires_at = now() - interval '1 second'"); await as(db, parent);
    await refused(db, 'select public.preview_parent_link($1)', [code], '22023'); await refused(db, 'select public.claim_parent_link($1,$2)', [code, riaChild], '22023');
    expect(await visible(parent)).toEqual({ feed: 0, links: 0, requests: 0 });
  });
  it('S-13 T6 a used link cannot be reused: a second claim by the same parent for another child, or by anyone else, is refused', async () => {
    const code = await issue(db); await as(db, parent); await claim(db, code);
    await refused(db, 'select public.claim_parent_link($1,$2)', [code, devChild], '22023');
    await as(db, other); await refused(db, 'select public.claim_parent_link($1,$2)', [code, otherRiaChild], '22023');
    await as(db, parent); expect(await visible(parent)).toMatchObject({ requests: 1 });
  });
  it('S-13 T7 a claim from an unverified email is refused (42501) and consumes nothing', async () => {
    const code = await issue(db); await db.exec('reset role'); await db.query('update auth.users set email_confirmed_at=null where id=$1', [parent]); await as(db, parent);
    await refused(db, 'select public.claim_parent_link($1,$2)', [code, riaChild], '42501');
    await db.exec('reset role'); await db.query('update auth.users set email_confirmed_at=now() where id=$1', [parent]); await as(db, parent);
    expect(await claim(db, code)).toBeTruthy();
  });
  it('S-13 T8 direct reads are blocked by row security: parent@ and other@ read no student, note, link or request of the academy; before approval parent@ sees no update', async () => {
    await queueUpdate(db); const code = await issue(db); await as(db, parent); await claim(db, code);
    for (const who of [parent, other]) {
      await as(db, who);
      for (const t of ['students', 'observations', 'batches', 'enrolments', 'parent_feedback_handoffs', 'parent_coach_links']) expect(await count(db, `select * from public.${t}`), `${t} rows visible to ${who}`).toBe(0);
    }
    await as(db, other); expect(await count(db, 'select * from public.parent_connection_requests')).toBe(0);
    await refused(db, 'select public.review_parent_connection_request($1,true)', [(await (async () => { await db.exec('reset role'); return (await db.query<{ id: string }>('select id from public.parent_connection_requests')).rows[0].id; })())], '42501');
  });
  it('S-13 T9 an anonymous client cannot preview or claim an invite', async () => {
    const code = await issue(db); await db.exec('reset role; set role anon');
    await refused(db, 'select public.preview_parent_link($1)', [code], '42501'); await refused(db, 'select public.claim_parent_link($1,$2)', [code, riaChild], '42501');
  });
  it('S-13 T10 claiming twice with the same code and child is one request (double tap)', async () => {
    const code = await issue(db); await as(db, parent); const first = await claim(db, code); expect(await claim(db, code)).toBe(first);
    expect(await visible(parent)).toMatchObject({ requests: 1 });
  });
  it('S-13 T11 the coach cannot approve a request after the parent changed the child details (fresh match review required)', async () => {
    const code = await issue(db); await as(db, parent); const request = await claim(db, code);
    await db.query("update public.family_children set name='Riya' where id=$1", [riaChild]); await as(db, coach);
    await refused(db, 'select public.review_parent_connection_request($1,true)', [request], '40001');
    expect(await visible(parent)).toMatchObject({ links: 0 });
  });
});
