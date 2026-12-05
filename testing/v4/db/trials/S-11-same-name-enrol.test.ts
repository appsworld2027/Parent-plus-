// S-11 (CP-J3, R-J3): Enrol after a trial when a child with the same name exists: warn, never merge records by name, parent confirmation required.
// DISPOSABLE in-memory database only. Fixture: two children named "Aarav" (different parents) in The Creative Room.
import type { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { blocked } from '../../helpers';
import { accept, academy, as, batch, boot, coach, failure, id, mk, ok, propose, rows, status } from './support';

let db: PGlite;
const P1 = '+910000000101', P2 = '+910000000202';
beforeAll(async () => { db = await boot(); }, 120_000);
afterAll(async () => { await db?.close(); });
beforeEach(async () => { await db.exec('reset role'); await db.exec('delete from public.trial_requests; delete from public.enrolments; delete from public.student_contacts; delete from public.students'); });
async function child(n: number, name: string, phone: string) {
  await db.exec('reset role'); const s = id(7000 + n);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,$3)`, [s, academy, name]);
  await db.query(`insert into public.student_contacts(academy_id,student_id,name,phone,is_primary) values ($1,$2,'Fictional Parent',$3,true)`, [academy, s, phone]);
  return s;
}
/** A trial request that is ready to enrol: time proposed, accepted, family replied yes (the recorded parent confirmation). */
async function ready(name: string, phone: string) {
  const r = await mk(db, name, { phone }); await propose(db, r); await accept(db, r); await as(db, coach); await ok(db, `select public.log_seat_reply('${r}','accepted')`); return r;
}
const named = async (name: string) => (await rows(db, `select id from public.students where name='${name}' order by id`)).map(r => r.id as string);
const enrolments = async () => (await rows(db, 'select student_id from public.enrolments')).map(r => r.student_id as string);

describe('S-11 enrol never merges by name', () => {
  it('S-11 T1 different parents, same name: enrol creates a second Aarav and leaves the first untouched', async () => {
    const first = await child(1, 'Aarav', P1); const r = await ready('Aarav', P2); await as(db, coach);
    expect(await ok(db, `select public.enrol_trial_child('${r}','Fictional Parent Two')`)).toBe(true);
    const all = await named('Aarav'); expect(all).toHaveLength(2); expect(all).toContain(first);
    expect((await status(db, r)).enrolled_student_id).not.toBe(first);
    expect(await enrolments()).toEqual([(await status(db, r)).enrolled_student_id]);
  });
  blocked('P41', 'S-11 T2 same name and same phone is still not merged: the new enrolment never reuses the existing child record', async () => {
    const first = await child(1, 'Aarav', P1); const r = await ready('Aarav', P1); await as(db, coach);
    await failure(db, `select public.enrol_trial_child('${r}','Fictional Parent')`);
    expect((await status(db, r)).enrolled_student_id, 'trial enrolled onto the existing same-name child').not.toBe(first);
    expect(await enrolments(), 'the existing child got a new enrolment from a name match').not.toContain(first);
  }, 'V6');
  it('S-11 T3 same parent, two children both named Aarav: enrol is refused, nothing is created, the request stays accepted', async () => {
    await child(1, 'Aarav', P1); await child(2, 'Aarav', P1); const r = await ready('Aarav', P1); await as(db, coach);
    expect(await failure(db, `select public.enrol_trial_child('${r}','Fictional Parent')`)).toContain('More than one child matches');
    expect(await named('Aarav')).toHaveLength(2); expect(await enrolments()).toEqual([]); expect((await status(db, r)).status).toBe('accepted');
  });
  it('S-11 T4 enrolling twice creates one enrolment and one child', async () => {
    const r = await ready('Meher', P2); await as(db, coach);
    expect(await ok(db, `select public.enrol_trial_child('${r}','Fictional Parent')`)).toBe(true);
    expect(await ok(db, `select public.enrol_trial_child('${r}','Fictional Parent')`)).toBe(false);
    expect(await named('Meher')).toHaveLength(1); expect(await enrolments()).toHaveLength(1);
  });
  it('S-11 T5 no parent confirmation, no enrolment: an accepted request without the family yes is refused', async () => {
    const r = await mk(db, 'Meher', { phone: P2 }); await propose(db, r); await accept(db, r); await as(db, coach);
    expect(await failure(db, `select public.enrol_trial_child('${r}','Fictional Parent')`)).toContain('Not ready to enrol');
    expect(await named('Meher')).toHaveLength(0); expect((await status(db, r)).status).toBe('accepted');
  });
  it('S-11 T6 a merge cannot be forced through the API: the coach role cannot write trial_requests.enrolled_student_id or move an enrolment by hand', async () => {
    const first = await child(1, 'Aarav', P1); const r = await ready('Aarav', P2); await as(db, coach);
    expect(await failure(db, `update public.trial_requests set enrolled_student_id='${first}', status='enrolled' where id='${r}'`)).toContain('permission denied');
    await db.exec('reset role'); expect((await status(db, r)).enrolled_student_id).toBeNull();
  });
  it('S-11 T7 different name on the same phone is a new child (siblings are never matched by phone alone)', async () => {
    const first = await child(1, 'Aarav', P1); const r = await ready('Anaya', P1); await as(db, coach);
    expect(await ok(db, `select public.enrol_trial_child('${r}','Fictional Parent')`)).toBe(true);
    expect((await status(db, r)).enrolled_student_id).not.toBe(first); expect(await named('Anaya')).toHaveLength(1);
  });
});
