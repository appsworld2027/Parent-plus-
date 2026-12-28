// What waits on the phone stands where it will stand when it is sent (P358).
import { expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import type { ClassMemoryRow } from '../src/contracts/classReview';
import { withWaiting } from '../src/v6/memory/service';
it('more for a saved review: the answer about the aim given before stays, unless there is a new one', () => {
  const had = { session_id: 's1', mine: true, notes: [], reflections: [], done: [], review: { id: 'r1', revision: 1, aim: 'yes', pace: 'long', saved_at: 'x' } } as unknown as ClassMemoryRow, more = (aim: 'no' | null) => ({ review: { id: 'r1', session: 's1', mode: 'write' as const, aim }, lines: [], skills: [], reflections: [], base: 1, shown: { batch: 'b', className: 'C', startsAt: '', endsAt: '', children: {} }, state: 'waiting' as const });
  expect(withWaiting([had], [more(null)], 'u')[0].review).toMatchObject({ aim: 'yes', pace: 'long' }); expect(withWaiting([had], [more('no')], 'u')[0].review?.aim).toBe('no');
});
