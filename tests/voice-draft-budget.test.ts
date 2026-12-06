// QA-DEF-2701: the voice draft request gets the server's transcription budget, and a draft the server
// finished after the client gave up is found again instead of claiming "Your recording is kept".
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { requestBudgetMs } from '../src/auth/requestBudget';
import { draftForNote, type PendingDraft, type ReviewClient } from '../src/voice/service';

describe('requestBudgetMs', () => {
  it('gives voice-draft 45 s (server transcription budget is 40 s)', () => {
    expect(requestBudgetMs('https://x.supabase.co/functions/v1/voice-draft')).toBe(45_000);
  });
  it('keeps the other budgets', () => {
    expect(requestBudgetMs('https://x.supabase.co/functions/v1/scan-roster')).toBe(65_000);
    expect(requestBudgetMs('https://x.supabase.co/storage/v1/object/parentplus-class-media/a.jpg')).toBe(90_000);
    expect(requestBudgetMs('https://x.supabase.co/rest/v1/batches')).toBe(15_000);
  });
});
describe('draftForNote', () => {
  const d = (noteId: string): PendingDraft => ({ draftId: `d-${noteId}`, noteId, academyId: 'a', batchId: 'b', createdAt: 'x', items: [] });
  const client = (rows: PendingDraft[]): ReviewClient => ({ pending: async () => rows, rpc: async () => ({ data: null, error: null }) });
  it('finds the draft made from this recording', async () => { expect((await draftForNote('n2', client([d('n1'), d('n2')])))?.draftId).toBe('d-n2'); });
  it('returns null when there is none', async () => { expect(await draftForNote('n3', client([d('n1')]))).toBeNull(); });
});
