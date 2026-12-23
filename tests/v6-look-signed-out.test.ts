// SO-01: the app opening with nobody signed in removes the kept look (name, subjects, gender), with or without a sign-out event.
import { expect, test, vi } from 'vitest';
const fake = vi.hoisted(() => ({ removed: [] as string[], answer: { data: { session: null as unknown }, error: null as unknown }, listen: null as null | ((event: string, session: unknown) => void) }));
vi.mock('react', () => ({ useSyncExternalStore: () => undefined }));
vi.mock('../src/auth/client', () => ({ supabase: { auth: { onAuthStateChange: (f: (event: string, session: unknown) => void) => { fake.listen = f; }, getSession: async () => { if (fake.answer.error === 'throws') throw new Error('no answer'); return fake.answer; } } } }));
vi.mock('../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => undefined, removeItem: async (k: string) => { fake.removed.push(k); } } }));
import '../src/v6/look/saved';

test.each([['INITIAL_SESSION', null, 1], ['SIGNED_OUT', null, 1], ['INITIAL_SESSION', { user: { id: 'u1' } }, 0], ['TOKEN_REFRESHED', { user: { id: 'u1' } }, 0]] as const)('%s with %o', async (event, session, times) => {
  fake.removed.length = 0; fake.answer = { data: { session: null }, error: null };
  fake.listen!(event, session);
  await new Promise(r => setTimeout(r, 20));
  expect(fake.removed).toEqual(Array(times).fill('v6look'));
});
// Without a connection the library first says "nobody" for a sign-in that is stored but could not be renewed (older than an hour). That is not a sign-out.
test.each([['it could not be renewed', { data: { session: null }, error: { name: 'AuthRetryableFetchError' } }], ['nobody can answer', { data: { session: null }, error: 'throws' }], ['somebody is signed in after all', { data: { session: { user: { id: 'u1' } } }, error: null }]])('the first event says nobody, but %s: the look stays', async (_, answer) => {
  fake.removed.length = 0; fake.answer = answer; fake.listen!('INITIAL_SESSION', null); await new Promise(r => setTimeout(r, 20)); expect(fake.removed).toEqual([]);
});
