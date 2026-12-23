// SO-01: the app opening with nobody signed in removes the kept look (name, subjects, gender), with or without a sign-out event.
import { expect, test, vi } from 'vitest';
const fake = vi.hoisted(() => ({ removed: [] as string[], listen: null as null | ((event: string, session: unknown) => void) }));
vi.mock('react', () => ({ useSyncExternalStore: () => undefined }));
vi.mock('../src/auth/client', () => ({ supabase: { auth: { onAuthStateChange: (f: (event: string, session: unknown) => void) => { fake.listen = f; } } } }));
vi.mock('../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined, removeItem: async (k: string) => { fake.removed.push(k); } } }));
import '../src/v6/look/saved';

test.each([['INITIAL_SESSION', null, 1], ['SIGNED_OUT', null, 1], ['INITIAL_SESSION', { user: { id: 'u1' } }, 0], ['TOKEN_REFRESHED', { user: { id: 'u1' } }, 0]] as const)('%s with %o', async (event, session, times) => {
  fake.removed.length = 0;
  fake.listen!(event, session);
  await new Promise(r => setTimeout(r, 0));
  expect(fake.removed).toEqual(Array(times).fill('v6look'));
});
