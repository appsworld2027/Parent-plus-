// Until a coach's subject is read, and when it cannot be read, no subject's lessons are shown as if they were theirs.
import { describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: null, academy: null }) }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'id' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined, removeItem: async () => undefined } }));
import { coachFrom } from '../../src/v6/shell/coachFrom';
import { NOBODY } from '../../src/ui/v6/look';

describe('a coach whose subject is not known', () => {
  it('is nobody’s drawing coach: the neutral words and course, only the glow is drawing’s (06-CONTENT-LIBRARY section 9 rule 1)', () => {
    for (const coach of [NOBODY, coachFrom({ name: 'Coach', subjects: [], gender: '' })]) { expect(coach.subject).toBe('general'); expect(coach.home).toBe('drawing'); }
    expect(coachFrom({ name: 'Coach', subjects: [], gender: '' }).subjects).toEqual(['general']);
    expect(coachFrom({ name: 'Coach', subjects: ['football'], gender: '' }).subject).toBe('football');
  });
});
