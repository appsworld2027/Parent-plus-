// What the app does with a message to families whose answer never comes (QA-DEF-14601; review P267 of #874). A database in memory that stores the message and then loses the answer.
import { beforeEach, expect, test, vi } from 'vitest';
const db = vi.hoisted(() => ({ said: [] as { key: string; message: string }[], lose: 0, state: 'not_sent', oneStep: true, refuse: '' }));
const lost = { data: null, error: { message: 'TypeError: Failed to fetch' } };
vi.mock('../src/auth/client', () => ({ supabase: {
  rpc: async (name: string, a: any) => {
    if (name === 'mark_class_notice_sent') { db.state = 'sent'; return { data: true, error: null }; }
    if (name === 'tell_class_families' && !db.oneStep) return { data: null, error: { code: 'PGRST202' } };
    if (!/^(tell_class_families|send_batch_announcement)$/.test(name)) return { data: null, error: null };
    if (db.refuse) return { data: null, error: { code: db.refuse } };
    const duplicate = db.said.some(m => m.key === a.key_in);
    if (name === 'tell_class_families' && !duplicate && db.state === 'sent') return { data: [{ duplicate: true, recipients: null, told: true }], error: null };
    if (db.lose > 0) { db.lose--; return lost; } // it never arrived
    if (!duplicate) db.said.push({ key: a.key_in, message: a.message }); return { data: [{ duplicate, recipients: 2 }], error: null };
  },
  from: () => ({ select: () => ({ eq: () => ({ single: async () => ({ data: { status: 'cancelled', starts_at: '2026-12-23T10:30:00+00:00', ends_at: '2026-12-23T11:30:00+00:00', notice_state: db.state }, error: null }) }) }) }),
} }));
vi.mock('../src/today/pushNotify', () => ({ notifyFamilies: async () => undefined }));
import { openPost, problem, sendToFamilies, tellFamilies } from '../src/v6/classes/service';
import { seen } from '../src/v6/shell/seen';
const c = { id: 'c1', batchId: 'b1', session: { id: 'c1', status: 'cancelled', starts_at: '2026-12-23T10:30:00+00:00' } } as never;
beforeEach(() => { Object.assign(db, { said: [], lose: 0, state: 'not_sent', oneStep: true, refuse: '' }); seen.forget(); });

test.each([true, false])('this phone hears nothing twice while another phone has told families: its own message is not sent as well (one step: %s)', async oneStep => {
  Object.assign(db, { oneStep, lose: 2 }); db.said.push({ key: 'other phone', message: 'Off' }); const going = tellFamilies(c, 'Off today', 1); setTimeout(() => { db.state = 'sent'; }, 100);
  expect(await going).toMatchObject({ told: true }); expect(db.said.map(m => m.message)).toEqual(['Off']);
});
test('a class message without an answer: nobody can say, and the same words keep their key in a later sheet', async () => {
  db.lose = 2; const e = await sendToFamilies('b1', 'Bring paint', 'k1').catch(e => e); expect(problem(e)).toBe('classes.not-known'); expect(openPost('b1')).toBe('Bring paint'); expect(openPost('b2')).toBe('');
  await sendToFamilies('b1', 'Bring paint', 'k2'); expect(db.said).toEqual([{ key: 'k1', message: 'Bring paint' }]); expect(openPost('b1')).toBe('');
  await sendToFamilies('b1', 'Bring paint', 'k3'); expect(db.said.map(m => m.key)).toEqual(['k1', 'k3']);
});
test('two texts without an answer keep their own keys; a refused one is not kept', async () => {
  db.lose = 4; for (const [m, k] of [['One', 'k1'], ['Two', 'k2']]) await sendToFamilies('b1', m, k).catch(() => undefined); expect(openPost('b1')).toBe('Two');
  await sendToFamilies('b1', 'One', 'k3'); expect(db.said.map(m => m.key)).toEqual(['k1']); expect(openPost('b1')).toBe('Two');
  db.refuse = '22023'; expect(problem(await sendToFamilies('b1', 'Two', 'k4').catch(e => e))).toBe('classes.changed-meanwhile'); expect(openPost('b1')).toBe('');
});
test('signed out: nothing of it is kept, also when the answer fails to come only afterwards', async () => {
  db.lose = 2; const going = sendToFamilies('b1', 'Bring paint', 'k1').catch(() => undefined); setTimeout(() => seen.forget(), 100); await going; expect(openPost('b1')).toBe('');
});
