// The owner sends whole-class feedback an invited coach saved: a family whose child is paused in that class is left out (review of #805). A8.
import { expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { sendSaved, type SavedNote } from '../src/v6/students/ownerReview';

const note = (over: Partial<SavedNote> = {}): SavedNote => ({ id: 'n', batch: 'b', text: 'We drew today.', revision: 1, oneChild: false, kids: ['k1', 'k2'], coach: '', ...over }), everyone = [{ id: 'k1', name: 'Mira' }, { id: 'k2', name: 'Kabir' }];
const server = (n: SavedNote) => { const queued: string[][] = []; return { queued, rc: { rpc: async (name: string, a: Record<string, any>) => {
  if (name === 'v6_waiting_for_owner') return { data: [{ id: n.id, batch_id: n.batch, note: n.text, revision: n.revision, audience: n.oneChild ? 'student' : 'batch', student_ids: n.kids }], error: null };
  if (name === 'queue_parent_feedback') { queued.push(a.selected_students); return { data: a.selected_students, error: null }; } return { data: null, error: null }; } } as never }; };
it('goes to the others, and says to whom', async () => { const n = note(), s = server(n); expect(await sendSaved('a', n, everyone, s.rc, ['k2'])).toEqual(['k1']); expect(s.queued).toEqual([['k1']]); });
it('is not sent when everyone is paused', async () => { const n = note(), s = server(n); await expect(sendSaved('a', n, everyone, s.rc, ['k1', 'k2'])).rejects.toThrow(); expect(s.queued).toEqual([]); });
it('a note about the paused child still goes to them', async () => { const n = note({ oneChild: true, kids: ['k2'] }), s = server(n); expect(await sendSaved('a', n, everyone, s.rc, ['k2'])).toEqual(['k2']); });
