// QA-DEF-2101: a failed coach-feedback feed must not make an existing family look brand new.
// QA-DEF-601: plain form validation never offers "Retry family connection".
import { beforeEach, describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => ({ failFeed: false }));
vi.mock('../src/auth/client', () => {
  const rows = (table: string) => {
    const q: Record<string, unknown> = {};
    for (const k of ['select', 'order', 'eq', 'range']) q[k] = () => q;
    const answer = () => table === 'parent_feedback_feed' && state.failFeed ? { data: null, error: { code: '503', message: 'down' } }
      : { data: table === 'family_children' ? [{ id: 'c1', family_id: 'f1', name: 'Fictional Mira', born_on: null, color: 'mint', archived_at: null }] : [], error: null };
    q.then = (ok: (v: unknown) => unknown) => Promise.resolve(answer()).then(ok);
    return q;
  };
  return { supabase: { from: rows, rpc: async () => ({ data: [], error: null }) } };
});
import { loadParentData, offersConnectionRetry } from '../src/parent/service';

beforeEach(() => { state.failFeed = false; });
describe('loadParentData partial failure (QA-DEF-2101)', () => {
  it('keeps the family records and flags only the feed when the feed fails', async () => {
    state.failFeed = true;
    const data = await loadParentData('f1');
    expect(data.children.map(c => c.name)).toEqual(['Fictional Mira']);
    expect(data.feedback).toEqual([]);
    expect(data.feedbackFailed).toBe(true);
  });
  it('reports no feed failure when the feed answers', async () => {
    const data = await loadParentData('f1');
    expect(data.feedbackFailed).toBe(false);
  });
});
describe('offersConnectionRetry (QA-DEF-601)', () => {
  it('is false for form validation messages', () => {
    for (const m of ['Enter your name and a family name.', 'Enter a child name.', 'Choose a date.', 'This invitation is not valid.']) expect(offersConnectionRetry(m)).toBe(false);
  });
  it('is true for load and connection failures', () => {
    expect(offersConnectionRetry('This could not be confirmed. Keep your entries and retry, or refresh your saved records.')).toBe(true);
    expect(offersConnectionRetry('Child saved, but profiles could not refresh. Retry loading child profiles to continue.')).toBe(true);
    expect(offersConnectionRetry('Coach updates could not load. Your family records are here; retry to load them.')).toBe(true);
  });
  it('is false with no error', () => { expect(offersConnectionRetry('')).toBe(false); });
});
