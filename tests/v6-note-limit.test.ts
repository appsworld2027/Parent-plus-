// A message to families is as long as the server can check for other children's names in time; longer ones are stopped before anything is saved. Fictional data only.
import { expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { NOTE_LETTERS, tooManyLetters } from '../src/shared/noteLimit';
import { approvalProblem, approveVoiceDraft, type ReviewItem } from '../src/voice/service';

const item = (id: string, length: number, over: Partial<ReviewItem> = {}): ReviewItem => ({ id, studentId: 'k1', text: 'a'.repeat(length), decision: 'approve', ...over }), kids = [{ id: 'k1', name: 'Mira' }];
it('counts letters as the database does: an emoji is one, spaces around the message none', () => {
  expect([0, 1, NOTE_LETTERS].map(n => tooManyLetters('a'.repeat(n)))).toEqual([0, 0, 0]); expect(tooManyLetters('a'.repeat(NOTE_LETTERS + 3))).toBe(3); expect(tooManyLetters('🙂'.repeat(NOTE_LETTERS))).toBe(0); expect(tooManyLetters(`  ${'a'.repeat(NOTE_LETTERS)}\n`)).toBe(0);
});
it('one message of several is too long: nothing is saved, sent or given to a child, and the coach reads by how much and what to do', async () => {
  const rpc = vi.fn(async () => ({ data: null, error: null })), items = [item('i1', 20, { assign: true }), item('i2', NOTE_LETTERS + 12)];
  await expect(approveVoiceDraft({ academy: 'a', batch: 'b', draftId: 'd', items, batchStudents: kids, ordinary: {} }, { rpc, pending: async () => [] } as never)).rejects.toThrow('This message is 12 over the limit of 2,000 characters. Shorten it, or send the rest as a second message.'); expect(rpc).not.toHaveBeenCalled();
});
it('exactly at the limit goes; a long one that is left out stops nothing', () => { expect(approvalProblem([item('i1', NOTE_LETTERS)], kids)).toBeNull(); expect(approvalProblem([item('i1', 20), item('i2', NOTE_LETTERS * 2, { decision: 'skip' })], kids)).toBeNull(); });
