// P125, S2: a coach's subject is called by its own name everywhere, parents' pages included. A handwriting or tuition coach (from the earlier app) was shown as "Drawing".
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({}) }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {} } }));
vi.mock('../../src/v6/shell/registry', () => ({ lanes: {} }));
import { ALL_PACK_CODES, PACK_MANIFESTS } from '../../src/curriculum';
import { coachFrom } from '../../src/v6/shell/coachFrom';

const nameOf = (code: string) => coachFrom({ name: 'Asha', subjects: [code], gender: '' }).subjectName;
describe('the name of a subject', () => {
  it.each(ALL_PACK_CODES.filter(c => c !== 'general'))('%s has its own', code => { expect(nameOf(code)).toBe(PACK_MANIFESTS[code].label); });
  it('one without a name gets a plain word, never a neighbour’s', () => { for (const code of ['general', 'pottery']) expect(nameOf(code), code).toBe('Activity'); });
});
