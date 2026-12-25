// What families receive once the coach has left (P291's table in #891; P308, 25 Dec 2026): nothing goes that had not begun to go; once the first family has it, the rest follows. Fictional data.
import { beforeEach, describe, expect, it, vi } from 'vitest';
const db = vi.hoisted(() => ({ calls: [] as string[], on: {} as Record<string, () => unknown>, now: { status: 'scheduled', starts_at: '2026-12-23T10:30:00+00:00', ends_at: '2026-12-23T11:30:00+00:00', notice_state: 'not_sent' }, look: () => {} }));
const answer = async (name: string) => { db.calls.push(name); return (db.on[name]?.() ?? { data: [{ duplicate: false, recipients: 2, told: true }], error: null }) as never; };
vi.mock('../src/auth/client', () => ({ supabase: { rpc: (name: string) => answer(name), from: () => ({ select: () => ({ eq: () => ({ single: async () => { db.look(); return { data: db.now, error: null }; } }) }) }) } }));
vi.mock('../src/today/pushNotify', () => ({ notifyFamilies: async () => undefined }));
vi.mock('../src/roster/service', () => ({ saveStudent: vi.fn() }));
vi.mock('../src/classes/service', () => ({ cancelClass: async () => { db.calls.push('cancel'); }, saveClass: async () => { db.calls.push('save class'); } }));
import { cancelOne, openMessage, openPost, restoreOne, moveOne, sendToFamilies, tellFamilies } from '../src/v6/classes/service';
import { seen } from '../src/v6/shell/seen';
import { saveForOwner, sendApproved } from '../src/v6/students/send';
import { sendSaved, type SavedNote } from '../src/v6/students/ownerReview';
import { sendAll } from '../src/v6/today/actions';
import { Left } from '../src/ui/v6/still';
import { approveVoiceDraft, type ReviewClient, type ReviewItem } from '../src/voice/service';

const kids = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira Sen' }], lost = { data: null, error: { message: 'TypeError: Failed to fetch' } };
let here = true; const still = () => here;
/** The coach leaves while `at` is on its way, the `nth` time. */
const server = (at = '', nth = 1, extra: Record<string, (a: any) => unknown> = {}) => { const calls: string[] = []; let n = 0;
  const rc: ReviewClient = { pending: async () => [], coachId: async () => 'coach', rpc: async (name, a: any) => { calls.push(name); if (name === at && ++n === nth) here = false; if (extra[name]) return extra[name](a) as never;
    return { error: null, data: name === 'save_observation' ? { id: a.target_observation, status: 'recorded', revision: 1 } : name === 'queue_parent_feedback' ? a.selected_students : null }; } };
  return { rc, calls, of: (x: string) => calls.filter(c => c === x).length }; };
beforeEach(() => { here = true; Object.assign(db, { calls: [], on: {}, look: () => {} }); db.now.notice_state = 'not_sent'; seen.forget(); });

describe('one message from the form', () => {
  const msg = { id: 'm1', academy: 'a', batch: 'b', child: 'k2', text: 'Mira Sen worked on shapes with Rohanbhai.', starts: [], inClass: kids, everyone: [...kids, { id: 'k3', name: 'Rohan' }], skills: [], milestone: '', ordinary: ['Rohanbhai'] };
  it('is not sent when the coach left while it was being saved', async () => { const s = server('save_observation'); await expect(sendApproved(msg, s.rc, undefined, still)).rejects.toBeInstanceOf(Left); expect(s.of('queue_parent_feedback')).toBe(0); });
  it('is not even saved when the coach left before that', async () => { const s = server('v6_ordinary_words'); await expect(sendApproved(msg, s.rc, undefined, still)).rejects.toBeInstanceOf(Left); expect(s.calls).toEqual(['v6_ordinary_words']); });
  it('is sent while the coach is there', async () => { const s = server(); await sendApproved(msg, s.rc, undefined, still); expect(s.of('queue_parent_feedback')).toBe(1); });
  it('is not sent a second time after a lost answer when the coach has left, and nobody says it was not sent', async () => {
    const s = server('queue_parent_feedback', 1, { queue_parent_feedback: () => lost }); await expect(sendApproved(msg, s.rc, undefined, still)).rejects.toThrow('We don’t know yet if this was sent.'); expect(s.of('queue_parent_feedback')).toBe(1);
  });
  it('is not shown to the owner either', async () => { const s = server('v6_ordinary_words'); await expect(saveForOwner(msg, s.rc, undefined, still)).rejects.toBeInstanceOf(Left); expect(s.of('save_observation')).toBe(0); });
});
describe('a draft of several messages', () => {
  const items = [{ id: 'i1', studentId: 'k1', text: 'Aarav mixed two colours.', decision: 'approve' }, { id: 'i2', studentId: 'k2', text: 'Mira drew a tree.', decision: 'approve' }] as ReviewItem[], base = { academy: 'a', batch: 'b', draftId: 'd', items, batchStudents: kids, everyone: kids, ordinary: {}, still };
  it('stops as a whole before the first has gone, and stays open', async () => { const s = server('save_observation'); await expect(approveVoiceDraft(base, s.rc)).rejects.toBeInstanceOf(Left); expect(s.calls).toEqual(['save_observation']); });
  it('goes on to the end once the first family has it', async () => { const s = server('queue_parent_feedback'); await approveVoiceDraft(base, s.rc); expect(s.of('queue_parent_feedback')).toBe(2); expect(s.of('finish_voice_draft')).toBe(1); });
  it('for the owner: the same, by what the owner has been asked', async () => {
    const asked: string[] = [], one = server('save_observation'); await expect(approveVoiceDraft({ ...base, saveOnly: true, saved: async id => { asked.push(id); } }, one.rc)).rejects.toBeInstanceOf(Left); expect(asked).toEqual([]);
    here = true; await approveVoiceDraft({ ...base, saveOnly: true, saved: async id => { asked.push(id); here = false; } }, server().rc); expect(asked).toEqual(['i1', 'i2']);
  });
});
describe('a message a coach saved for the owner', () => {
  const note: SavedNote = { id: 'n1', batch: 'b', text: 'Mira drew with Rohanbhai.', revision: 1, oneChild: true, kids: ['k2'], coach: 'Asha' }, all = [...kids, { id: 'k3', name: 'Rohan' }], waiting = { v6_waiting_for_owner: () => ({ data: [{ id: 'n1', batch_id: 'b', note: note.text, revision: 1, audience: 'student', student_ids: ['k2'] }], error: null }) };
  it.each(['v6_waiting_for_owner', 'v6_ordinary_words'])('is not sent when the owner left during %s', async at => { const s = server(at, 1, waiting); await expect(sendSaved('a', note, all, s.rc, [], ['Rohanbhai'], still)).rejects.toBeInstanceOf(Left); expect(s.calls.at(-1)).toBe(at); });
});
describe('Approve and send all', () => {
  const draft = (id: string, child: string, text: string) => ({ draftId: id, batchId: 'b1', items: [{ id: `i-${id}`, studentId: child, name: null, text, scope: 'student' as const, sendable: true }] }), go = (rc: ReviewClient) => sendAll({ academyId: 'a', owner: true, drafts: [draft('d1', 'k1', 'Aarav mixed two colours.'), draft('d2', 'k2', 'Mira drew a tree.')], kids: { b1: kids }, everyone: kids, spellings: { scripts: [], said: [] }, client: rc, still });
  it('sends nothing when the owner left Today before the first went', async () => { const s = server('save_observation'); expect(await go(s.rc)).toEqual({ ok: false, left: true }); expect(s.of('queue_parent_feedback')).toBe(0); });
  it('sends all once the first went', async () => { const s = server('queue_parent_feedback'); expect(await go(s.rc)).toMatchObject({ ok: true, sent: 2 }); });
});
describe('a message to a class', () => {
  const c = { id: 'c1', batchId: 'b1', session: { id: 'c1', status: 'cancelled', starts_at: db.now.starts_at } } as never, left = () => { here = false; return { data: null, error: null }; }, lostAndLeft = () => { here = false; return lost; };
  it('is not sent when the sheet was put away while the answers about names were on their way, and is not remembered as unsure', async () => {
    db.on = { v6_ordinary_words: left }; await expect(sendToFamilies('b1', 'Bring paint', 'k', 'a', ['paint'], still)).rejects.toBeInstanceOf(Left); expect(openPost('b1')).toBe('');
    here = true; await expect(tellFamilies(c, 'Off today', 1, {}, 'a', ['Off'], undefined, still)).rejects.toBeInstanceOf(Left); expect(openMessage(c)).toBeNull(); expect(db.calls).toEqual(['v6_ordinary_words', 'v6_ordinary_words']);
  });
  it('is not sent again after a lost answer, and the next sheet starts with it', async () => {
    db.on = { send_batch_announcement: lostAndLeft }; await expect(sendToFamilies('b1', 'Bring paint', 'k', 'a', [], still)).rejects.toThrow(); expect(db.calls).toEqual(['send_batch_announcement']); expect(openPost('b1')).toBe('Bring paint');
  });
  it('goes while the sheet is open', async () => { await sendToFamilies('b1', 'Bring paint', 'k', 'a', ['paint'], still); expect(db.calls).toEqual(['v6_ordinary_words', 'send_batch_announcement']); });
});
describe('a change of a class, tried again after a lost answer', () => {
  const c = { id: 'c1', batchId: 'b1', session: { id: 'c1', status: 'scheduled', starts_at: db.now.starts_at, ends_at: db.now.ends_at } } as never;
  it.each([['cancelled', (a: any) => cancelOne(c, 'Rain today', a, still)], ['moved', (a: any) => moveOne(c, '2026-12-24T10:30:00Z', '2026-12-24T11:30:00Z', a, still)], ['put back', (a: any) => restoreOne('a', c, 'Asia/Kolkata', a, still)]] as const)('is not %s when the sheet was put away while the class was being read', async (what, go) => {
    if (what === 'put back') db.now.status = 'cancelled'; db.look = () => { here = false; }; await expect(go({ unsure: true })).rejects.toBeInstanceOf(Left); db.now.status = 'scheduled'; expect(db.calls).toEqual([]);
  });
});
