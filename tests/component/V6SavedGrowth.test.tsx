// A growth idea of the course that the coach saved on Expansion opportunities can be read again under "Your saved ideas" (P294).
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({}) }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {} } }));
vi.mock('../../src/v6/shell/registry', () => ({ lanes: {} }));
import { getPack } from '../../src/curriculum';
import { ideasOf } from '../../src/v6/classes/SavedIdeas';

const t = (key: string) => key;
describe('a saved growth idea', () => {
  it('stands under its own words and opens the page it was saved on; V6’s own steps still do', () => {
    expect(ideasOf(['dr-grow-1', 'growth.trial-session'], getPack('drawing'), t as never)).toEqual([
      { id: 'dr-grow-1', title: 'Comic club', line: 'A weekly hour where learners make and trade short comics.', steps: [], grow: true },
      { id: 'growth.trial-session', title: 'opps.start-a-trial-session', line: 'opps.let-new-families-try-you', steps: [], grow: true }]);
  });
  it('an idea of a course the coach does not teach has no words here', () => { expect(ideasOf(['dr-grow-1'], getPack('phonetics'), t as never)).toEqual([]); expect(ideasOf(['dr-grow-1'], null, t as never)).toEqual([]); });
});
