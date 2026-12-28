// QA-DEF-2701: the voice draft request gets the server's transcription budget, and a draft the server
// finished after the client gave up is found again instead of claiming "Your recording is kept".
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { requestBudgetMs } from '../src/auth/requestBudget';
import { APP_WAITS_MS, REVIEW_FUNCTIONS, SERVER_MS } from '../src/contracts/reviewAi';
import { draftForNote, type PendingDraft, type ReviewClient } from '../src/voice/service';

describe('requestBudgetMs', () => {
  it('gives voice-draft 45 s (server transcription budget is 40 s)', () => {
    expect(requestBudgetMs('https://x.supabase.co/functions/v1/voice-draft')).toBe(45_000);
  });
  it('gives week-voice the same 45 s, and week-read a little more than the 20 s it is waited for (V6.4)', () => {
    // V6.6: as long as the contract says, a second longer than the server (src/contracts/reviewAi.ts).
    for (const [name, ms] of [['words', 45_000], ['sort', 15_000], ['moment', 45_000]] as const) { expect(requestBudgetMs(`https://x.supabase.co/functions/v1/${REVIEW_FUNCTIONS[name]}`)).toBe((name === 'sort' ? 60_000 /* long notes, sortWaitMs (P343) */ : ms) + 1_000); /* the screen gives up first, at the contract's time (P346) */ expect(APP_WAITS_MS[name]).toBe(ms); expect(ms).toBeGreaterThan(SERVER_MS[name]); }
    expect(requestBudgetMs('https://x.supabase.co/functions/v1/week-voice')).toBe(45_000); expect(requestBudgetMs('https://x.supabase.co/functions/v1/week-read')).toBe(25_000);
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

// P28 review of #332 [medium]: the server can finish the draft after the 45 s client budget, so look for it a few times.
import { awaitLateDraft } from '../src/voice/service';
describe('awaitLateDraft', () => {
  it('keeps looking and returns the draft once the server has saved it', async () => {
    const find = vi.fn().mockResolvedValueOnce(null).mockResolvedValueOnce(null).mockResolvedValueOnce({ draftId: 'late' });
    const wait = vi.fn(async (_ms: number) => {});
    expect((await awaitLateDraft('n1', { find, wait, tries: 3, intervalMs: 10000 }))?.draftId).toBe('late');
    expect(find).toHaveBeenCalledTimes(3); expect(wait).toHaveBeenCalledTimes(2); expect(wait).toHaveBeenCalledWith(10000);
  });
  it('gives up after the last try with null, and a failing lookup counts as not found', async () => {
    const find = vi.fn().mockRejectedValueOnce(new Error('net')).mockResolvedValue(null);
    expect(await awaitLateDraft('n1', { find, wait: async () => {}, tries: 3, intervalMs: 1 })).toBeNull();
    expect(find).toHaveBeenCalledTimes(3);
  });
  it('defaults to three looks 15 s apart (about 30 s after the 45 s budget)', async () => {
    const wait = vi.fn(async (_ms: number) => {});
    await awaitLateDraft('n1', { find: async () => null, wait });
    expect(wait.mock.calls.map(c => c[0])).toEqual([15000, 15000]);
  });
});

// Only a request the app gave up on (network or time budget) can still finish on the server; a server reply is final.
import { requestVoiceDraft } from '../src/voice/service';
describe('requestVoiceDraft failure kinds', () => {
  const invoke = (error: unknown) => ({ batchAcademy: vi.fn(), rpc: vi.fn(), upload: vi.fn(), invoke: vi.fn(async () => { throw error; }) });
  it('a fetch or abort failure is marked late (the server may still save the draft)', async () => {
    for (const e of [Object.assign(new Error('Failed to send a request to the Edge Function'), { name: 'FunctionsFetchError' }), Object.assign(new Error('The operation was aborted'), { name: 'AbortError' })])
      await expect(requestVoiceDraft('n1', invoke(e) as never)).rejects.toMatchObject({ late: true, message: 'The draft could not be made. Your recording is kept. Try again.' });
  });
  it('a server reply (HTTP error) is final and not marked late', async () => {
    const err = await requestVoiceDraft('n1', invoke(Object.assign(new Error('Edge Function returned a non-2xx status code'), { name: 'FunctionsHttpError' })) as never).catch(e => e);
    expect(err.late).toBeUndefined(); expect(err.message).toBe('The draft could not be made. Your recording is kept. Try again.');
  });
});
