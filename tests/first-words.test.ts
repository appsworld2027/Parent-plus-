// QA-DEF-1101, V6.6: only the words that can be shown before the app itself is there come with the first download (scripts/first-words.mjs). A word that is missing there would be an empty place on the screen, so this holds the two lists to the code.
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { firstWords } from '../scripts/first-words.mjs';
import { words } from '../src/library/arrived';

const json = (f: string) => JSON.parse(readFileSync(`src/library/data/copy/${f}`, 'utf8')) as Record<string, string>;
let dir = '';
const tree = (files: Record<string, string>) => { dir = mkdtempSync(join(tmpdir(), 'words-')); for (const [f, text] of Object.entries(files)) { mkdirSync(dirname(join(dir, f)), { recursive: true }); writeFileSync(join(dir, f), text); } return dir; };
afterEach(() => { if (dir) rmSync(dir, { recursive: true, force: true }); dir = ''; });

describe('what the script finds', () => {
  const copy = 'src/library/data/copy/', base = {
    [`${copy}app.en.json`]: JSON.stringify({ 'a.one': '1', 'a.two': '2', 'a.three': '3', 'a.far': '4', 'a.near': '5', 'w.x-title': 'x', 'w.y-title': 'y', 'w.other': 'o', 'g.hello': 'h', 'a.phone': 'p' }), [`${copy}lanes/shell.en.json`]: JSON.stringify({ 's.lane': 'lane', 's.unused': 'u' }),
    'src/library/late.ts': 'export {};', 'App.tsx': "import { a } from './src/a'; export const p = [() => import('./src/coach'), () => import('./src/guest')]; a;",
    'src/a.ts': "import type { T } from './typed'; import './side'; export const a = 'a.one';", 'src/typed.ts': "export type T = 1; export const t = 'a.three';", 'src/side.ts': "import './hand'; export const s = (x: string) => `w.${x}-title`;", 'src/hand.ts': 'export {};', 'src/hand.native.ts': "export const h = 'a.phone';",
    'src/coach.ts': "import('./app'); import('./near'); export const c = ['s.lane'];", 'src/near.ts': "export const n = 'a.near';", 'src/app.ts': "import './library/late'; export const f = 'a.far';", 'src/guest.ts': "export const g = ['a.one', 'g.hello'];",
  };
  it('what comes with a way in, also from a lane, a template, an import for its effect and the phone’s own file; not a type, not what waits for the app', () => {
    const w = firstWords(tree(base), ['src/guest.ts']); expect(Object.keys(w.first).sort()).toEqual(['a.near', 'a.one', 'a.phone', 's.lane', 'w.x-title', 'w.y-title']); expect(w.first['s.lane']).toBe('lane');
  });
  it('a visitor gets what their page adds', () => { expect(firstWords(tree(base), ['src/guest.ts']).guest).toEqual({ 'g.hello': 'h' }); });
});
describe('the lists in the repository', () => {
  const found = firstWords('.');
  it('are what the code needs today (node scripts/first-words.mjs writes them)', () => { expect(json('first.en.json')).toEqual(found.first); expect(json('guest.en.json')).toEqual(found.guest); });
  it('hold the sign-in and leave Record, the review and the rest of the app to come with the app', () => {
    for (const k of ['welcome.open-my-invitation', 'reconnect.title', 'outbox.kept', 'auth.verify-email']) expect(found.first, k).toHaveProperty([k]);
    for (const k of ['check.lost', 'rec.about', 'chist.overview', 'settings.record-starts', 'fees.confirm-paid']) expect(found.first, k).not.toHaveProperty([k]); expect(Object.keys(found.first).length).toBeLessThan(700);
  });
  it('with the app every word of every lane is there', async () => {
    expect(Object.keys(words).length).toBe(Object.keys(found.first).length); await import('../src/library/late'); const { LANE_FILES } = await import('../scripts/build-copy-seed.mjs');
    for (const f of ['app.en.json', ...LANE_FILES.map((l: string) => `lanes/${l}.en.json`)]) expect(words, f).toMatchObject(json(f));
  });
});
