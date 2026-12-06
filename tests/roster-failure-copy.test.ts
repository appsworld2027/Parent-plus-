// P28 batch 3 (a): roster failures speak to the coach, never about a "coding partner" or a setup script.
import { describe, expect, it, vi } from 'vitest';
vi.mock('../src/auth/client', () => ({ supabase: null }));
import { rosterFailure } from '../src/roster/service';
describe('rosterFailure copy', () => {
  it('a missing database update (42703, 42883, PGRST202, PGRST204) has coach-facing copy with a next step', () => {
    for (const code of ['42703', '42883', 'PGRST202', 'PGRST204']) {
      const text = rosterFailure({ code }, 'fallback');
      expect(text).not.toMatch(/coding partner|setup script|database update/i);
      expect(text).toMatch(/^This part of Students is not ready on the server yet\. Your entries are not lost; try again later\. Reference: /);
    }
  });
});
