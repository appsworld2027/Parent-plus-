// QA-DEF-15043: the letters of the screens before V6 are asked for as a family with its file. Given as a bare object, expo-font took the name "Bricolage" for an address: the site answered with its page, and the browser said "Failed to decode downloaded font".
import { expect, it, vi } from 'vitest';
const load = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('expo-font', () => ({ loadAsync: load }));
vi.mock('../src/start/fonts', () => ({ earlierFont: () => ({ fontFamily: 'Bricolage', fontDefinitions: [{ path: 7, weight: '200 800' }] }) }));
vi.mock('../src/start/files', () => ({ filesOnTheirWay: () => undefined }));
vi.mock('../src/start/part', () => ({ part: () => ({}) }));
import { withLetters } from '../src/start/parts';

it('a part of the app before V6 comes with its letters, asked for by file and never by name', async () => {
  expect(await withLetters(async () => 'part')()).toBe('part');
  expect(load).toHaveBeenCalledExactlyOnceWith([{ fontFamily: 'Bricolage', fontDefinitions: [{ path: 7, weight: '200 800' }] }]);
});
