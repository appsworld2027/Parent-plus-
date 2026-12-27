// The lane's hard rules, at the door everything leaves by. V6-R-24 (only approved words), V6-R-25 (never twice), V6-R-26 (never another family), AGENTS.md A8 (in the app only).
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { saveForOwner, sendApproved, type Outgoing } from '../src/v6/students/send';
import { askOwner, returnedToMe, savedForOwner, sendSaved, type SavedNote } from '../src/v6/students/ownerReview';
import { newId } from '../src/v6/students/newId';
import { approveVoiceDraft, type ReviewClient } from '../src/voice/service';

vi.mock('../src/auth/client', () => ({ supabase: null }));
vi.mock('../src/roster/service', () => ({ saveStudent: vi.fn() })); // it brings the phone's own modules; each test gives its own
const kids = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira S' }], other = { id: 'k9', name: 'Zoya' };
const server = (fail?: string) => { const calls: [string, any][] = [], notes: unknown[] = [];
  const rc: ReviewClient = { pending: async () => [], coachId: async () => 'coach', notify: async (b, p) => { notes.push([b, p]); }, rpc: async (name, a: any) => { calls.push([name, a]); if (name === fail) return { data: null, error: { message: 'x' } };
    return { error: null, data: name === 'save_observation' ? { id: a.target_observation, status: 'recorded', revision: 1 } : name === 'queue_parent_feedback' ? a.selected_students : null }; } };
  return { rc, calls, notes, of: (n: string) => calls.filter(c => c[0] === n).map(c => c[1]) }; };
const msg = (o: Partial<Outgoing> = {}): Outgoing => ({ id: 'm1', academy: 'a', batch: 'b', child: null, text: 'Today the group worked on shapes. Try at home: Draw one circle.', starts: ['Draw one circle.'], inClass: kids, everyone: [...kids, other], skills: ['Focus'], milestone: '', ...o });

describe('what leaves', () => {
  it('a group message goes to the class, word for word, and to nobody else', async () => {
    const s = server(); await sendApproved(msg(), s.rc);
    expect(s.of('save_observation')[0]).toMatchObject({ note_text: msg().text, audience_kind: 'batch', recipient_ids: ['k1', 'k2'], desired_status: 'recorded' });
    expect(s.of('queue_parent_feedback')[0].selected_students).toEqual(['k1', 'k2']); expect(s.of('finish_voice_draft')).toEqual([]); expect(s.of('v6_save_feedback_facts')).toEqual([]);
  });
  it('a child’s message has that child’s family as its only reader', async () => {
    const s = server(); await sendApproved(msg({ child: 'k2', text: 'Mira S worked on shapes.' }), s.rc);
    expect(s.of('save_observation')[0]).toMatchObject({ audience_kind: 'student', recipient_ids: ['k2'] }); expect(s.of('queue_parent_feedback')[0].selected_students).toEqual(['k2']);
    expect(s.of('v6_save_feedback_facts')).toEqual([{ target_observation: 'm1', seen_skills: ['Focus'], reached_milestone: '' }]);
  });
  it.each([
    ['a group message that names a child of the class', { text: 'Well done Aarav today.' }], ['a group message that names a child of another class', { text: 'zoya joined us.' }],
    ['a group message with a word that looks like a nickname', { text: 'Today the group cheered for Aru.' }], ['a child’s message that names a classmate', { child: 'k2', text: 'Mira S helped Aarav.' }],
    ['a child’s message that names a child of another class', { child: 'k2', text: 'Mira S played with Zoya.' }], ['an empty message', { text: '  ' }], ['a class with nobody in it', { inClass: [] }],
  ] as [string, Partial<Outgoing>][])('%s is refused before the server is asked for anything', async (_, change) => { const s = server(); await expect(sendApproved(msg(change), s.rc)).rejects.toThrow(); expect(s.calls).toEqual([]); expect(s.notes).toEqual([]); });
  it('a failure is told, and a second try is the same message', async () => {
    const s = server('queue_parent_feedback'); await expect(sendApproved(msg(), s.rc)).rejects.toThrow('Could not send to parents. Try again.'); expect(s.notes).toEqual([]);
    await expect(sendApproved(msg(), s.rc)).rejects.toThrow(); expect(new Set(s.of('save_observation').map(c => c.target_observation))).toEqual(new Set(['m1']));
  });
  it('progress that cannot be kept does not turn a sent message into a failure', async () => { await expect(sendApproved(msg({ child: 'k2', text: 'Mira S tried.' }), server('v6_save_feedback_facts').rc)).resolves.toBeUndefined(); });
  it('the push says nothing about a child', async () => { const s = server(); await sendApproved(msg({ child: 'k2', text: 'Mira S worked on shapes.' }), s.rc); expect(JSON.stringify(s.notes)).not.toMatch(/Mira|shapes|k2/); });
  it('a safety note is never sent, and an undecided one stops the whole draft', async () => {
    const s = server(), item = { id: 'i', studentId: 'k1', text: 'Aarav was hurt.' };
    await expect(approveVoiceDraft({ academy: 'a', batch: 'b', draftId: 'd', batchStudents: kids, items: [{ ...item, decision: 'approve', flag: 'injury' }] }, s.rc)).rejects.toThrow('never sent');
    await expect(approveVoiceDraft({ academy: 'a', batch: 'b', draftId: 'd', batchStudents: kids, items: [{ ...item, decision: null }] }, s.rc)).rejects.toThrow(); expect(s.calls).toEqual([]);
  });
});
describe('an invited coach: approved words wait for the owner', () => {
  it('are saved under the same checks, and nothing is queued or pushed to a family', async () => {
    const s = server(); await saveForOwner(msg({ child: 'k2', text: 'Mira S worked on shapes.' }), s.rc); expect(s.calls.map(c => c[0])).toEqual(['save_observation']); expect(s.of('save_observation')[0]).toMatchObject({ note_text: 'Mira S worked on shapes.', recipient_ids: ['k2'] }); expect(s.notes).toEqual([]);
    const t = server(); await expect(saveForOwner(msg({ child: 'k2', text: 'Mira S helped Aarav.' }), t.rc)).rejects.toThrow(); expect(t.calls).toEqual([]);
  });
});
describe('the owner sends what a coach saved', () => {
  const everyone = [{ id: 'k1', name: 'Aarav Rao' }, { id: 'k2', name: 'Mira S' }, { id: 'k9', name: 'Zoya' }], saved = (o: Partial<SavedNote> = {}): SavedNote => ({ id: 'n1', batch: 'b', text: 'Mira S tried hard.', revision: 3, oneChild: true, kids: ['k2'], coach: 'Fictional Coach', ...o });
  const row = (n: SavedNote) => ({ id: n.id, batch_id: n.batch, note: n.text, revision: n.revision, audience: n.oneChild ? 'student' : 'batch', student_ids: n.kids, coach_name: n.coach });
  const holding = (...notes: SavedNote[]) => { const s = server(), rpc = s.rc.rpc; return { ...s, rc: { ...s.rc, rpc: async (name: string, a: Record<string, unknown>) => { const r = await rpc(name, a); return name === 'v6_waiting_for_owner' ? { data: notes.map(row), error: null } : r; } } as ReviewClient }; };
  it('the saved note itself, at the revision that was read, to its own families only; no second copy', async () => {
    const s = holding(saved()); await sendSaved('a', saved(), everyone, s.rc); expect(s.calls).toEqual([['v6_waiting_for_owner', { target_academy: 'a' }], ['queue_parent_feedback', { target_academy: 'a', target_observation: 'n1', expected_revision: 3, target_request: 'n1', selected_students: ['k2'], selected_media: [] }]]); expect(JSON.stringify(s.notes)).not.toMatch(/Mira|k2/);
  });
  it('is sent once it is stored: a phone notice that never answers, or fails, holds up nothing (as QA-DEF-13553)', async () => {
    const lost = vi.fn(), late = Symbol('late'); process.on('unhandledRejection', lost);
    for (const notify of [() => new Promise<void>(() => undefined), () => { throw new Error('no function'); }, async () => { throw new Error('push down'); }]) { const s = holding(saved()), asked = vi.fn(notify); expect(await Promise.race([sendSaved('a', saved(), everyone, { ...s.rc, notify: asked }), new Promise(r => setTimeout(() => r(late), 200))])).toEqual(['k2']); expect(asked).toHaveBeenCalledTimes(1); }
    await new Promise(r => setTimeout(r, 20)); process.off('unhandledRejection', lost); expect(lost).not.toHaveBeenCalled();
  });
  it.each([['given back or sent from another screen', []], ['reworded since it was read', [saved({ revision: 4, text: 'Mira S tried.' })]]] as [string, SavedNote[]][])('an old screen cannot send a note that was %s (review of #748)', async (_, now) => { const s = holding(...now); await expect(sendSaved('a', saved(), everyone, s.rc)).rejects.toThrow(); expect(s.of('queue_parent_feedback')).toEqual([]); expect(s.notes).toEqual([]); });
  it.each([['another child', { text: 'Mira S helped Aarav.' }], ['a child in a group message', { oneChild: false, kids: ['k1', 'k2'], text: 'Zoya joined us.' }], ['nobody', { kids: [] }], ['two families for one child', { kids: ['k1', 'k2'] }]] as [string, Partial<SavedNote>][])('refuses one about %s before the server is asked', async (_, o) => { const s = server(); await expect(sendSaved('a', saved(o), everyone, s.rc)).rejects.toThrow(); expect(s.calls).toEqual([]); });
  it('a server without the marker lists nothing and says the coach must tell the owner; any other failure is a failure', async () => {
    const answer = (code: string) => ({ ...server().rc, rpc: async () => ({ data: null, error: { code } }) }); for (const c of ['PGRST202', '42883']) { expect(await savedForOwner('a', answer(c))).toEqual([]); expect(await returnedToMe('a', answer(c))).toEqual([]); expect(await askOwner('n1', answer(c))).toBe(false); }
    await expect(savedForOwner('a', answer('42501'))).rejects.toBeTruthy(); await expect(askOwner('n1', answer('500'))).rejects.toBeTruthy();
  });
});
describe('the code itself', () => {
  const files = readdirSync('src/v6/students').map(f => [f, readFileSync(`src/v6/students/${f}`, 'utf8')] as const);
  it('only the review sends, and only from its button', () => {
    expect(files.filter(([, s]) => /sendApproved\(|approveVoiceDraft\(/.test(s)).map(([f]) => f).sort()).toEqual(['ReviewScreen.tsx', 'send.ts']);
    expect(files.filter(([, s]) => /queue_parent_feedback['"]|save_observation['"]/.test(s)).map(([f]) => f)).toEqual(['ownerReview.ts']);
    expect(files.filter(([, s]) => /sendSaved\(/.test(s)).map(([f]) => f).sort()).toEqual(['SavedNotes.tsx', 'ownerReview.ts']);
  });
  it('knows no WhatsApp, and shares nothing but the invitation', () => {
    expect(files.filter(([, s]) => /whatsapp|wa\.me|mailto:|sms:/i.test(s))).toEqual([]);
    expect(files.filter(([, s]) => /Share\.share|clipboard/.test(s)).map(([f]) => f)).toEqual(['ParentSheet.tsx']);
  });
});
describe('adding children', () => {
  it('gives each a proper id of its own', () => { const ids = Array.from({ length: 200 }, newId); expect(new Set(ids).size).toBe(200); expect(ids.every(i => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(i))).toBe(true); });
});
