import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/auth/client', () => ({ supabase: null }));
import { begunSince, knownFor } from '../src/v6/classes/teachFacts';

// QA-DEF-15088: what was read before a class began is shown for it, and no lesson is saved from it.
const read = '2026-12-21T09:30:00.000Z', session = (id: string, starts_at: string, status = 'scheduled') => ({ id, batch_id: 'b1', starts_at, status });
describe('facts read before a class began', () => {
  it('are only remembered for that class, and stay sure for one that had begun', () => {
    const teach = { now: read, sessions: [] };
    expect(knownFor(teach, '2026-12-21T10:30:00Z')).toMatchObject({ remembered: true });
    expect(knownFor(teach, '2026-12-21T09:30:00Z')).toBe(teach); expect(knownFor(teach, '2026-12-21T09:00:00+00:00')).toBe(teach); expect(knownFor(teach, undefined)).toBe(teach);
  });
  it('are asked for again once per class that began since, never for one to come, of before, or cancelled', () => {
    const teach = { now: read, sessions: [session('before', '2026-12-21T09:00:00Z'), session('now', '2026-12-21T10:30:00Z'), session('off', '2026-12-21T10:30:00Z', 'cancelled'), session('later', '2026-12-21T12:30:00Z')] };
    expect(begunSince(teach, Date.parse('2026-12-21T10:29:59Z'))).toBe(''); expect(begunSince(teach, Date.parse('2026-12-21T10:30:00Z'))).toBe('now'); expect(begunSince(null)).toBe(''); expect(begunSince({ sessions: teach.sessions })).toBe('');
  });
});
