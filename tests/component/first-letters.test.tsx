// @vitest-environment happy-dom
// The letters of the app before V6 come with a part that may still show a piece of it (src/start/parts.ts). expo-font takes a list of families; one family alone is read as a table of names and addresses, and no letter ever came.
import { expect, it, vi } from 'vitest';
const loadAsync = vi.hoisted(() => vi.fn(async (_: unknown) => undefined));
vi.mock('expo-font', () => ({ loadAsync, isLoaded: () => false }));
vi.mock('../../src/start/fonts', () => ({ earlierFont: () => ({ fontFamily: 'Bricolage', fontDefinitions: [{ path: 1, weight: '200 800' }] }) }));
import { withLetters } from '../../src/start/parts';
it('asks for the family as a list, and the part is there', async () => { expect(await withLetters(async () => 'screens')()).toBe('screens'); expect(loadAsync.mock.calls).toEqual([[[{ fontFamily: 'Bricolage', fontDefinitions: [{ path: 1, weight: '200 800' }] }]]]); });
