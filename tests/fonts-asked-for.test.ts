// QA-DEF-15043: the letters of the screens before V6 are asked for as a family with its file. Given as a bare object, expo-font took the name "Bricolage" for an address: the site answered with its page, and the browser said "Failed to decode downloaded font".
import { expect, it, vi } from 'vitest';
const load = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock('expo-font', () => ({ loadAsync: load }));
vi.mock('../src/start/fonts', () => ({ earlierFont: () => ({ fontFamily: 'Bricolage', fontDefinitions: [{ path: 7, weight: '200 800' }] }) }));
vi.mock('../src/start/files', () => ({ filesOnTheirWay: () => undefined }));
vi.mock('../src/start/part', () => ({ part: () => ({}) }));
import { earlierLetters } from '../src/start/parts';

it('asked for by file and never by name; nothing breaks when they do not come', async () => {
  await earlierLetters(); expect(load).toHaveBeenCalledExactlyOnceWith([{ fontFamily: 'Bricolage', fontDefinitions: [{ path: 7, weight: '200 800' }] }]);
  load.mockRejectedValueOnce(new Error('no connection')); await expect(earlierLetters()).resolves.toBeUndefined();
});
