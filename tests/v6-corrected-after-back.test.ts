// P306's review of #894 (25 Dec 2026): Approve, Back while the note is being saved, the words corrected, Approve again.
// The app's own approveVoiceDraft against the real SQL functions. Disposable in-memory Postgres (PGlite); fictional data only.
import type { PGlite } from '@electric-sql/pglite';
import { readFileSync } from 'node:fs';
import { supabaseDatabase } from './support/supabaseDatabase';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

const id = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, '0')}`;
const [owner, other, academy, batch, kidA, kidB] = [1, 2, 11, 31, 71, 72].map(id);
let db: PGlite;
const asUser = (u: string) => db.exec(`reset role; set request.jwt.claim.sub='${u}'; set role authenticated;`);
const asService = () => db.exec("reset role; set request.jwt.claim.sub=''; set role service_role;");
async function drafted() {
  await asUser(owner);
  const note = (await db.query<{ n: string }>('select public.create_voice_note($1,$2,null,60) as n', [academy, batch])).rows[0].n;
  await asService();
  const d = (await db.query<{ d: string }>('select public.save_voice_draft($1,$2,$3,$4::jsonb,$5) as d', [note, 'Fictional transcript', 'en',
    JSON.stringify([{ studentId: kidA, text: 'Aarav read two pages.' }, { studentId: kidB, text: 'Diya drew a map.' }]), 'Loose words'])).rows[0].d;
  await asUser(owner);
  const items = (await db.query<{ id: string; student_id: string | null; text: string }>('select id,student_id,text from public.voice_draft_items where draft_id=$1 order by text', [d])).rows;
  return { note, d, items };
}
beforeAll(async () => {
  db = await supabaseDatabase();
  await db.exec(readFileSync(new URL('../supabase/candidates/202612040010_voice_notes.sql', import.meta.url), 'utf8'));
}, 60_000);
beforeEach(async () => {
  await db.exec('begin');
  await db.query(`insert into auth.users(id,email,email_confirmed_at,is_anonymous) values ($1,'o@example.test',now(),false),($2,'x@example.test',now(),false)`, [owner, other]);
  await db.query('insert into public.academies(id,owner_id,name) values($1,$2,$3)', [academy, owner, 'Fictional A']);
  await db.query("insert into public.batches(id,academy_id,name,monthly_fee_paise) values($1,$2,'Art',0)", [batch, academy]);
  await db.query("insert into public.students(id,academy_id,name) values($1,$2,'Aarav Fiction'),($3,$2,'Diya Fiction')", [kidA, academy, kidB]);
  await db.query("insert into public.enrolments(academy_id,student_id,batch_id,starts_on) values($1,$2,$3,'2020-01-01'),($1,$4,$3,'2020-01-01')", [academy, kidA, batch, kidB]);
});
afterEach(async () => { await db.exec('rollback; reset role;'); });
afterAll(async () => { await db?.close(); });

vi.mock('../src/auth/client', () => ({ supabase: null })); vi.mock('../src/today/pushNotify', () => ({ notifyFamilies: async () => undefined }));
import { approveVoiceDraft, type ReviewClient } from '../src/voice/service';
/** The real functions; the coach leaves while `at` is answered. */
let here = true; const calls: string[] = [];
const client = (at = ''): ReviewClient => ({ pending: async () => [], coachId: async () => owner, rpc: async (name, a: any) => {
  calls.push(name); await asUser(owner); await db.exec('savepoint r'); const k = Object.keys(a ?? {}), row = name === 'save_observation';
  try { const rows = (await db.query<any>(`select * from public.${name}(${k.map((x, i) => `${x} => $${i + 1}`).join()})`, Object.values(a ?? {}))).rows; if (name === at) here = false; return { error: null, data: row ? rows[0] : name === 'queue_parent_feedback' ? rows.map(r => Object.values(r)[0]) : null } as never; }
  catch (e) { await db.exec('rollback to savepoint r'); return { data: null, error: { code: (e as any).code, message: (e as Error).message } } as never; } } });
const kids = [{ id: kidA, name: 'Aarav Fiction' }, { id: kidB, name: 'Diya Fiction' }];
const told = async () => { await db.exec('reset role'); return (await db.query<{ n: string }>("select snapshot->>'note' n from public.parent_feedback_handoffs order by 1")).rows.map(r => r.n); };
const go = async (d: string, items: any[], text: (t: string) => string, at = '') => approveVoiceDraft({ academy, batch, draftId: d, items: items.map(i => ({ id: i.id, studentId: i.student_id, text: text(i.text), scope: 'student' as const, decision: i.student_id === kidA ? 'approve' as const : 'skip' as const, flag: null })), batchStudents: kids, everyone: kids, ordinary: {}, still: () => here }, client(at)).then(() => 'sent', e => (e as Error).message);
describe('P306: Approve, a mistake seen, Back at once; then', () => {
  beforeEach(() => { here = true; calls.length = 0; });
  const one = async () => { const { d, items } = await drafted(); return { d, items }; };
  it('the same words again: sent once', async () => { const { d, items } = await one(); expect(await go(d, items, t => t, 'save_observation')).toBe('left'); expect(await told()).toEqual([]); here = true; expect(await go(d, items, t => t)).toBe('sent'); expect(await told()).toEqual(['Aarav read two pages.']); });
  it('the words corrected: the corrected message goes', async () => { const { d, items } = await one(); expect(await go(d, items, t => t, 'save_observation')).toBe('left'); here = true; const r = await go(d, items, () => 'Aarav read three pages.'); expect({ r, told: await told() }).toEqual({ r: 'sent', told: ['Aarav read three pages.'] }); });
  it('edited first, then the first words of the draft again (after the app was closed it is still refused: only this memory knows the version)', async () => { const { d, items } = await one(); expect(await go(d, items, () => 'Aarav read three pages.', 'save_observation')).toBe('left'); here = true; const r = await go(d, items, t => t); expect({ r, told: await told() }).toEqual({ r: 'sent', told: ['Aarav read two pages.'] }); });
});
/** The app was closed in between: a new copy of it, which remembers nothing. `lost`: the family gets it, and the coach no answer; `refuse`: the server says no to sending. `blind`: this coach may not read what has gone. */
const again = async (d: string, items: any[], text: (t: string) => string, { lost = false, refuse = false, blind = false } = {}) => {
  vi.resetModules(); const fresh = await import('../src/voice/service'), inner = client();
  const c: ReviewClient = { ...inner, rpc: async (name, a) => { if (name !== 'queue_parent_feedback' || !(lost || refuse)) return inner.rpc(name, a); if (refuse) return { data: null, error: { code: '42501', message: 'Feedback unavailable' } }; await inner.rpc(name, a); throw new TypeError('Failed to fetch'); },
    stored: async n => { await asUser(owner); const o = (await db.query<{ revision: number }>('select revision from public.observations where id=$1', [n])).rows[0]; return o ? { revision: o.revision, gone: !blind && (await db.query("select 1 from public.parent_feedback_handoffs where observation_id=$1 and state<>'cancelled'", [n])).rows.length > 0 } : null; } };
  return fresh.approveVoiceDraft({ academy, batch, draftId: d, items: items.map(i => ({ id: i.id, studentId: i.student_id, text: text(i.text), scope: 'student' as const, decision: i.student_id === kidA ? 'approve' as const : 'skip' as const, flag: null })), batchStudents: kids, everyone: kids, ordinary: {}, still: () => here }, c).then(() => 'sent', e => (e as Error).message);
};
describe('changed words after the app was closed, a refusal or a lost answer (P306 and P308 on #894)', () => {
  const FIRST = 'Aarav read two pages.', THREE = () => 'Aarav read three pages.', WENT = 'Your first message has already gone: to parents, or kept for those who are not connected yet. The new words were not sent. Tap Edit, then “Don’t send this one”, and write a new one if it still matters.';
  beforeEach(() => { here = true; });
  it('the app was closed after Back: the corrected words go, once', async () => { const { d, items } = await drafted(); expect(await go(d, items, t => t, 'save_observation')).toBe('left'); here = true; expect([await again(d, items, THREE), await told()]).toEqual(['sent', ['Aarav read three pages.']]); });
  it('sending was refused: the corrected words go, once', async () => { const { d, items } = await drafted(); expect(await again(d, items, t => t, { refuse: true })).not.toBe('sent'); expect([await again(d, items, THREE), await told()]).toEqual(['sent', ['Aarav read three pages.']]); });
  for (const blind of [false, true]) it(`it had gone and the answer was lost${blind ? ', and this coach cannot read that' : ''}: the family keeps the first words only, and the coach reads what helps; the first words again close the draft`, async () => {
    const { d, items } = await drafted(); expect(await again(d, items, t => t, { lost: true })).toMatch(/know/); expect([await again(d, items, THREE, { blind }), await told()]).toEqual([WENT, [FIRST]]); expect([await again(d, items, THREE, { blind }), await told()]).toEqual([WENT, [FIRST]]);
    if (!blind) { expect((await db.query<{ note: string }>('select note from public.observations')).rows).toEqual([{ note: FIRST }]); expect([await again(d, items, t => t), await told()]).toEqual(['sent', [FIRST]]); }
  });
});
