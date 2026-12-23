// The lane's hard rules, at the door everything leaves by. V6-R-24 (only approved words), V6-R-25 (never twice), V6-R-26 (never another family), AGENTS.md A8 (in the app only).
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { addChildren, saveForOwner, sendApproved, type Outgoing } from '../src/v6/students/send';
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
describe('the code itself', () => {
  const files = readdirSync('src/v6/students').map(f => [f, readFileSync(`src/v6/students/${f}`, 'utf8')] as const);
  it('only the review sends, and only from its button', () => {
    expect(files.filter(([, s]) => /sendApproved\(|approveVoiceDraft\(/.test(s)).map(([f]) => f).sort()).toEqual(['ReviewScreen.tsx', 'send.ts']);
    expect(files.filter(([, s]) => /queue_parent_feedback['"]|save_observation['"]/.test(s))).toEqual([]);
  });
  it('knows no WhatsApp, and shares nothing but the invitation', () => {
    expect(files.filter(([, s]) => /whatsapp|wa\.me|mailto:|sms:/i.test(s))).toEqual([]);
    expect(files.filter(([, s]) => /Share\.share|clipboard/.test(s)).map(([f]) => f)).toEqual(['ParentSheet.tsx']);
  });
});
describe('adding children', () => {
  it('gives each a proper id of its own', () => { const ids = Array.from({ length: 200 }, newId); expect(new Set(ids).size).toBe(200); expect(ids.every(i => /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(i))).toBe(true); });
  it('two with one name are two; only the ones not saved come back, under the same id', async () => {
    const all = ['Mira', 'Mira', 'Aarav'].map((name, i) => ({ id: `n${i}`, name }));
    const save = vi.fn(async (_: string, d: { id: string }) => { if (d.id === all[1].id) throw new Error('offline'); }); expect(await addChildren('a', all, null, save as never)).toEqual([all[1]]); expect(save).toHaveBeenCalledTimes(3);
  });
});
