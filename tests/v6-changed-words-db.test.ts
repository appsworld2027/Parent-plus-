// Changed words after a lost answer, against the real SQL functions and read rules (QA-DEF-14950, 14953, 14955, 14956; P311's cases on #895, P312). DISPOSABLE in-memory Postgres (PGlite); fictional names only.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync, readdirSync } from 'node:fs';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { supabaseDatabase } from './support/supabaseDatabase';
vi.mock('../src/auth/client', () => ({ supabase: null })); vi.mock('../src/today/pushNotify', () => ({ notifyFamilies: async () => undefined }));
import type { ReviewClient } from '../src/voice/service';
import { numberFor, sendApproved, saveForOwner, type First, type Outgoing } from '../src/v6/students/send';
import { createForms, numbered } from '../src/v6/students/formStore';
import { emptyForm } from '../src/v6/students/model';
import { oneNumber } from '../src/v6/students/oneSend';
import { askOwner, returnedToMe, savedForOwner } from '../src/v6/students/ownerReview';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, coach, academy, batch, ria, dev] = [1, 2, 11, 31, 21, 22].map(id);
let db: PGlite;
const cand = (f: string) => readFileSync(`supabase/candidates/${f}.sql`, 'utf8');
const as = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
beforeAll(async () => {
  db = await supabaseDatabase();
  for (const f of readdirSync('supabase/migrations').filter(f => f > '202611160014_verified_parent_connections.sql' && f <= '202612051200_families_held_left.sql').sort()) await db.exec(readFileSync(`supabase/migrations/${f}`, 'utf8'));
  for (const f of ['202611290034_coach_plus_p5', '202611300079_staff_assistant_attendance', '202611300081_assistant_first_marks_only', '202612010061_safety_indicator_and_card', '202612010062_safety_card_no_consent', '202612020010_enrolment_pause_resume', '202612051510_staff_roles_matrix', '202612070320_staff_coach_read']) await db.exec(cand(f));
  await db.exec(readFileSync('supabase/migrations/202612051610_observation_other_child_guard.sql', 'utf8'));
  for (const f of ['202612070330_staff_admin_read', '202612171200_staff_coach_access', '202612202335_staff_coach_read_gaps', '202612231920_v6_owner_review', '202612040010_voice_notes', '202612050030_voice_batch_safety', '202612050040_voice_retention', '202612050042_voice_no_direct_storage_delete', '202612252100_v6_staff_voice']) { try { await db.exec(cand(f)); } catch (e) { throw new Error(`${f}: ${(e as Error).message}`); } }
  await db.exec('reset role');
  for (const [u, e] of [[owner, 'o'], [coach, 'c']]) await db.query('insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,$2,now(),false)', [u, `${e}@example.test`]);
  await db.query(`insert into public.academies(id,owner_id,name) values ($1,$2,'Fictional A')`, [academy, owner]);
  await db.query(`insert into public.batches(id,academy_id,name) values ($1,$2,'Fictional Clay')`, [batch, academy]);
  await db.query(`insert into public.students(id,academy_id,name) values ($1,$2,'Ria Fiction'),($3,$2,'Dev Fiction')`, [ria, academy, dev]);
  await db.query(`insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values ($1,$2,$3,'2020-01-01'),($1,$4,$3,'2020-01-01')`, [academy, ria, batch, dev]);
  await as(owner); await db.query(`select public.grant_staff_role($1,'c@example.test','coach',array[$2]::uuid[])`, [academy, batch]); await db.exec('reset role');
}, 90_000);
beforeEach(async () => { await db.exec('reset role; begin'); });
afterEach(async () => { await db.exec('rollback; reset role'); });
afterAll(async () => { await db?.close(); });

type Item = { id: string; student_id: string | null; text: string; scope: 'student' | 'batch' };
const drafted = async (who: string, items: object[]) => {
  await as(who); const note = (await db.query<{ n: string }>('select public.create_voice_note($1,$2,null,60) n', [academy, batch])).rows[0].n;
  await db.exec("reset role; set request.jwt.claim.sub=''; set role service_role;");
  const d = (await db.query<{ d: string }>('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5) d', [note, 'Fictional words', 'en', JSON.stringify(items), ''])).rows[0].d;
  await db.exec('reset role'); return { d, items: (await db.query<Item>('select id,student_id,text,scope from public.voice_draft_items where draft_id=$1 order by text', [d])).rows };
};
const RIA = { studentId: ria, text: 'Ria read two pages.' }, DEV = { studentId: dev, text: 'Zebra drawn by Dev.' }, ALL = { studentId: null, text: 'We painted two walls.', scope: 'batch' };
type Hook = (name: string, args: any, run: () => Promise<any>) => Promise<any>;
const rpc = async (who: string, name: string, a: any) => {
  await as(who); await db.exec('savepoint r'); const k = Object.keys(a ?? {});
  try { const rows = (await db.query<any>(`select * from public.${name}(${k.map((x, i) => `${x} => $${i + 1}`).join()})`, Object.values(a ?? {}))).rows;
    return { error: null, data: name === 'save_observation' ? rows[0] : name === 'queue_parent_feedback' ? rows.map(r => Object.values(r)[0]) : rows }; }
  catch (e) { await db.exec('rollback to savepoint r'); return { data: null, error: { code: (e as any).code, message: (e as Error).message } }; }
};
/** As defaultReviewClient reads it, under the caller's own read rules. */
const stored = async (who: string, n: string) => { await as(who); const o = (await db.query<{ revision: number }>('select revision from public.observations where id=$1', [n])).rows[0], w = (await db.query("select id from public.parent_feedback_handoffs where observation_id=$1 and state<>'cancelled' limit 1", [n])).rows; return o ? { revision: Number(o.revision), gone: w.length > 0 } : null; };
const client = (who: string, hook: Hook = (_n, _a, run) => run(), read: (n: string) => Promise<any> = n => stored(who, n)): ReviewClient => ({ pending: async () => [], coachId: async () => who, rpc: (name, a) => hook(name, a, () => rpc(who, name, a)) as never, stored: read });
const kids = [{ id: ria, name: 'Ria Fiction' }, { id: dev, name: 'Dev Fiction' }], t = (k: string) => k;
/** A fresh copy of the app each time: it remembers nothing. */
const approve = async (who: string, d: string, items: Item[], words: Record<string, string>, c: ReviewClient, o: { skip?: string[]; owner?: boolean; tell?: () => void } = {}) => {
  vi.resetModules(); const { approveVoiceDraft } = await import('../src/voice/service'), { askOwner } = await import('../src/v6/students/ownerReview');
  return approveVoiceDraft({ academy, batch, draftId: d, items: items.map(i => ({ id: i.id, studentId: i.student_id, text: words[i.id] ?? i.text, scope: i.scope, decision: o.skip?.includes(i.id) ? 'skip' as const : 'approve' as const, flag: null })), batchStudents: kids, everyone: kids, ordinary: {}, t: t as never,
    ...(o.owner && { saveOnly: true, saved: async (n: string) => { if (!await askOwner(n, c, academy)) o.tell?.(); } }) }, c).then(() => 'sent', e => (e as Error).message);
};
const told = async () => { await db.exec('reset role'); return (await db.query<{ n: string }>("select snapshot->>'note' n from public.parent_feedback_handoffs where state<>'cancelled' order by 1")).rows.map(r => r.n); };
const note = async (n: string) => { await db.exec('reset role'); return (await db.query<{ note: string; revision: number }>('select note, revision from public.observations where id=$1', [n])).rows[0]; };
const lost: Hook = async (name, _a, run) => { if (name !== 'queue_parent_feedback') return run(); await run(); throw new TypeError('Failed to fetch'); };
/** The request never reached the server while the coach waited; `late()` lets it arrive now. */
const onTheWay = () => { let late = async () => {}; const hook: Hook = async (name, a, run) => { if (name !== 'queue_parent_feedback') return run(); late = async () => { await rpc(owner, name, a); }; throw new TypeError('Failed to fetch'); }; return { hook, late: () => late() }; };


let made = 100;
type Words = Omit<Outgoing, 'id'>;
const about = (child: string | null, text: string, inClass = kids): Words => ({ academy, batch, child, text, starts: [], inClass, everyone: kids, skills: [], milestone: '' });
/** What the screen does at "Approve and send": a number for these words, then the message under it. */
const press = async (who: string, first: First | undefined, m: Words, c: ReviewClient, { anyway = false, owner: forOwner = false } = {}) => {
  let number = first; try { number = await numberFor(first, m, { fresh: id(made++), anyway, sends: !forOwner }, c, t as never); await (forOwner ? saveForOwner : sendApproved)({ ...m, id: number.id }, c, t as never); return { said: 'sent', number }; } catch (e) { return { said: (e as Error).message, how: (e as { how?: string }).how, number }; }
};
const RED = 'Ria read two pages.', NEW = 'Ria read three pages.';
describe('the feedback form: the first answer was lost and the words are changed (QA-DEF-14950)', () => {
  const lostFirst = async (m = about(ria, RED)) => { const a = await press(owner, undefined, m, client(owner, lost)); expect(a.said).toBe('review.not-known'); return a.number!; };
  it('the first had gone: the new words do not go by themselves; as a correction they do', async () => {
    const first = await lostFirst(), b = await press(owner, first, about(ria, NEW), client(owner)); expect([b.how, await told()]).toEqual(['went', [RED]]);
    expect((await press(owner, b.number, about(ria, NEW), client(owner), { anyway: true })).said).toBe('sent'); expect(await told()).toEqual([NEW, RED]);
  });
  it('the first words again: sent once', async () => { const first = await lostFirst(), b = await press(owner, first, about(ria, NEW), client(owner)); expect((await press(owner, b.number, about(ria, RED), client(owner))).said).toBe('sent'); expect(await told()).toEqual([RED]); });
  it('the first never arrived: only the new words go, and the late first request is refused', async () => {
    const way = onTheWay(), a = await press(owner, undefined, about(ria, RED), client(owner, way.hook)), b = await press(owner, a.number, about(ria, NEW), client(owner)); expect(b.said).toBe('sent'); await way.late(); expect(await told()).toEqual([NEW]);
  });
  for (const why of ['the note', 'what has gone'] as const) it(`${why} cannot be read: the coach decides`, async () => {
    const first = await lostFirst(), blind = client(owner, undefined, async n => { if (why === 'the note') throw new TypeError('Failed to fetch'); return { ...(await stored(owner, n))!, gone: null }; });
    const b = await press(owner, first, about(ria, NEW), blind); expect([b.how, await told(), (await note(first.id)).note]).toEqual(['unknown', [RED], RED]);
    expect((await press(owner, b.number, about(ria, NEW), blind, { anyway: true })).said).toBe('sent'); expect(await told()).toEqual([NEW, RED]);
  });
  it('another child is chosen, the first never arrived: the late first request is refused, the other family gets theirs', async () => {
    const way = onTheWay(), a = await press(owner, undefined, about(ria, 'Drew a tall tree.'), client(owner, way.hook)), b = await press(owner, a.number, about(dev, 'Drew a tall tree.'), client(owner)); expect(b.said).toBe('sent'); await way.late();
    await db.exec('reset role'); expect((await db.query<{ s: string }>('select student_id s from public.parent_feedback_handoffs')).rows).toEqual([{ s: dev }]);
  });
  it('another child is chosen, and the first arrives while it is being stopped: the coach is told', async () => {
    const way = onTheWay(), a = await press(owner, undefined, about(ria, 'Drew a tall tree.'), client(owner, way.hook)); let n = 0;
    const b = await press(owner, a.number, about(dev, 'Drew a tall tree.'), client(owner, undefined, async x => { const s = await stored(owner, x); if (!n++) await way.late(); return s; })); expect([b.how, await told()]).toEqual(['went', ['Drew a tall tree.']]);
  });
  it('another child is chosen after the first had gone, or when nobody can read it: the coach is asked, nothing goes', async () => {
    const first = await lostFirst(); expect((await press(owner, first, about(dev, 'Drew a tree.'), client(owner))).how).toBe('went'); expect((await press(owner, first, about(dev, 'Drew a tree.'), client(owner, undefined, async () => { throw new TypeError('Failed to fetch'); }))).how).toBe('unknown'); expect(await told()).toEqual([RED]);
  });
  it('a child joined or left the class in between: a group message counts as one for others', async () => {
    const way = onTheWay(), a = await press(owner, undefined, about(null, 'We painted.'), client(owner, way.hook)), b = await press(owner, a.number, about(null, 'We painted.', [kids[0]]), client(owner)); expect(b.said).toBe('sent'); await way.late(); expect(await told()).toEqual(['We painted.']);
  });
  it('the save itself was lost, or was refused: the new words simply go', async () => {
    const a = await press(owner, undefined, about(ria, RED), client(owner, async (n, _a, run) => { if (n === 'save_observation') throw new TypeError('Failed to fetch'); return run(); })); expect(a.said).toBe('review.notes-not-saved'); expect((await press(owner, a.number, about(dev, 'Drew a tree.'), client(owner))).said).toBe('sent'); expect(await told()).toEqual(['Drew a tree.']);
  });
});
// The ruling of P397 for #955: the server says that the first did not go, so the new words go over it under the same number; the first was only late. With the real store, the real choice of a number and the real functions.
describe('the first request is only late: one message, and the coach is told truthfully which (QA-DEF-15078)', () => {
  const start = () => { const kept = new Map<string, string>(), store = createForms({ getItem: async k => kept.get(k) ?? null, setItem: async (k, v) => { kept.set(k, v); }, removeItem: async k => { kept.delete(k); } }), U = [owner, academy, batch] as const, ids: string[] = [];
    const go = async (text: string, c: ReviewClient, anyway = false) => {
      const was = store.written(...U); store.keep(...U, numbered({ ...was, form: { ...emptyForm(ria), mode: 'type', text }, openedFor: ria })); const now = store.written(...U), m = about(ria, text);
      let id = ''; try { const n = await oneNumber(store, { user: owner, place: academy, batch, now }, m, { anyway }, c, t as never); id = n.id; ids.push(id); const going = store.approve(...U, now, n); await sendApproved({ ...m, id }, c, t as never); store.forget(...U, going); return 'sent'; }
      catch (e) { const how = (e as { how?: string }).how; if (id) { if (how === 'went') store.over(owner, academy, id, { batch, w: now }); else store.failed(owner, academy, id, false); } return how ?? (e as Error).message; } };
    return { go, ids }; };
  for (const when of ['the first look', 'the second look', 'the save', 'the end'] as const) it(`it arrives after ${when}`, async () => {
    const way = onTheWay(), app = start(); expect(await app.go(RED, client(owner, way.hook))).toBe('review.not-known'); expect(await told()).toEqual([]); let looks = 0, arrived = false; const late = async () => { arrived = true; await way.late(); };
    const c = client(owner, async (n, _a, run) => { const x = await run(); if (when === 'the save' && n === 'save_observation' && !x.error) await late(); return x; }, async n => { const s = await stored(owner, n); if (++looks === (when === 'the first look' ? 1 : when === 'the second look' ? 2 : 0)) await late(); return s; });
    const said = await app.go(NEW, c); if (when === 'the end') await late(); expect(arrived).toBe(true); expect(new Set(app.ids).size).toBe(1);
    if (when.endsWith('look')) { expect([said, await told()]).toEqual(['went', [RED]]); expect(await app.go(NEW, client(owner), true)).toBe('sent'); expect(await told()).toEqual([NEW, RED]); } else expect([said, await told()]).toEqual(['sent', [NEW]]);
  });
  it('the first save itself is only late: it cannot take the place of the new words', async () => {
    let late = async () => {}; const app = start(), hook: Hook = async (n, a, run) => { if (n !== 'save_observation') return run(); late = async () => { await rpc(owner, n, a); }; throw new TypeError('Failed to fetch'); };
    await app.go(RED, client(owner, hook)); expect(await app.go(NEW, client(owner))).toBe('sent'); await late(); expect([await told(), (await note(app.ids.at(-1)!)).note]).toEqual([[NEW], NEW]);
  });
});
describe('a voice note: what the coach reads is true', () => {
  it('it had gone, and what is saved cannot be read just now: not "nothing was sent" (QA-DEF-14953)', async () => {
    const { d, items } = await drafted(owner, [RIA]); await approve(owner, d, items, {}, client(owner, lost)); const changed = { [items[0].id]: NEW };
    expect(await approve(owner, d, items, changed, client(owner, undefined, async () => { throw new TypeError('Failed to fetch'); }))).toBe('review.first-unknown');
    expect(await approve(owner, d, items, changed, client(owner, undefined, async n => ({ ...(await stored(owner, n))!, gone: null })))).toBe('review.first-unknown'); expect([await told(), (await note(items[0].id)).note]).toEqual([[RED], RED]);
    expect(await approve(owner, d, items, changed, client(owner))).toBe('review.words-went');
  });
  it('of several messages it says which one has gone (QA-DEF-14956)', async () => {
    const { d, items } = await drafted(owner, [RIA, DEV]); await approve(owner, d, items, {}, client(owner, lost)); const said: unknown[] = [];
    vi.resetModules(); const { approveVoiceDraft } = await import('../src/voice/service'); await approveVoiceDraft({ academy, batch, draftId: d, items: items.map(i => ({ id: i.id, studentId: i.student_id, text: i.id === items[0].id ? NEW : i.text, scope: i.scope, decision: 'approve' as const, flag: null })), batchStudents: kids, everyone: kids, ordinary: {}, t: ((k: string, v?: object) => `${k}${v ? JSON.stringify(v) : ''}`) as never }, client(owner)).catch(e => said.push(e.message, e.how, e.item));
    expect(said).toEqual(['review.message-about{"student":"Ria Fiction","line":"review.words-went"}', 'went', items[0].id]);
  });
  it('the words fit a family that is not connected yet, for whom the message is only kept (QA-DEF-14956)', async () => {
    const { shipped } = await import('../src/library'); await db.exec('reset role'); expect((await db.query('select 1 from public.parent_coach_links')).rows).toEqual([]); // nobody is connected here, and the server says "gone" all the same
    const first = (await press(owner, undefined, about(ria, RED), client(owner, lost))).number!; expect((await press(owner, first, about(ria, NEW), client(owner))).how).toBe('went');
    for (const k of ['review.words-went', 'review.first-went'] as const) { expect(shipped(k)).toMatch(/not connected yet/); expect(shipped(k)).not.toMatch(/Parents already have/); }
  });
});
describe('an invited coach: given back by the owner, then changed (QA-DEF-14955)', () => {
  const mine = () => client(coach);
  it('a voice note: the coach does not read that the owner sees it', async () => {
    const lostEnd: Hook = async (name, _a, run) => { if (name === 'finish_voice_draft') throw new TypeError('Failed to fetch'); return run(); }, { d, items } = await drafted(coach, [RIA]); await approve(coach, d, items, {}, client(coach, lostEnd), { owner: true }); await rpc(owner, 'v6_give_back', { target_observation: items[0].id });
    const tell = vi.fn(); await approve(coach, d, items, { [items[0].id]: NEW }, mine(), { owner: true, tell }); expect(await savedForOwner(academy, client(owner))).toEqual([]); expect(tell).toHaveBeenCalledTimes(1);
  });
  it('the form: the new words wait for the owner under their own number', async () => {
    const a = await press(coach, undefined, about(ria, RED), mine(), { owner: true }); expect(await askOwner(a.number!.id, mine(), academy)).toBe(true); await rpc(owner, 'v6_give_back', { target_observation: a.number!.id });
    const b = await press(coach, a.number, about(ria, NEW), mine(), { owner: true }); expect(b.said).toBe('sent'); expect(b.number!.after).toBe(a.number!.id); expect(await askOwner(b.number!.id, mine(), academy)).toBe(true);
    expect((await savedForOwner(academy, client(owner))).map(n => n.text)).toEqual([NEW]); expect((await returnedToMe(academy, mine())).map(n => n.id)).toEqual([a.number!.id]);
  });
  it('still waiting: the changed words take the place of the first', async () => { const a = await press(coach, undefined, about(ria, RED), mine(), { owner: true }); await askOwner(a.number!.id, mine(), academy); await press(coach, a.number, about(ria, NEW), mine(), { owner: true }); expect((await savedForOwner(academy, client(owner))).map(n => n.text)).toEqual([NEW]); });
});
