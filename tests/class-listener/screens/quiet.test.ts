// Nothing in the screens and the report can leave the phone by itself or write to a log (CONTRACT.md, "Privacy, as a test").
import { readdirSync, readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { lastBegun, MOST, placeOf, rowsOf } from '../../../listener/screens/rows.ts';
import { transcript } from './standin.ts';
const files = ['screens', 'report'].flatMap(d => readdirSync(new URL(`../../../listener/${d}/`, import.meta.url), { withFileTypes: true }).filter(f => f.isFile()).map(f => [`${d}/${f.name}`, readFileSync(new URL(`../../../listener/${d}/${f.name}`, import.meta.url), 'utf8')] as const));
it('no file names a way out, a web address, a log or another package', () => {
  expect(files.length).toBeGreaterThan(10);
  for (const [name, code] of files) { expect(code, name).not.toMatch(/\bfetch\b|XMLHttpRequest|WebSocket|https?:|sendBeacon|\bconsole\b|AsyncStorage|supabase/i); for (const [, from] of code.matchAll(/from '([^']+)'/g)) expect(from, name).toMatch(/^(\.\.?\/|react$|react-native$|react-native-safe-area-context$)/); }
});
it('the colours are still those of the app, and no file reaches into src/', () => { const theme = readFileSync(new URL('../../../src/ui/prototypeTheme.ts', import.meta.url), 'utf8'), kit = files.find(([n]) => n === 'screens/kit.tsx')![1], own = [...kit.match(/const c = \{(.*?)\} as const/)![1].matchAll(/(\w+): '(#\w+)'/g)]; expect(own.length).toBeGreaterThan(8); for (const [, k, v] of own) expect(theme, k).toContain(`${k}: '${v}'`); for (const [n, code] of files) expect(code, n).not.toMatch(/from '[^']*\/src\//); });
it('9,000 words: rows stay small, every word is there once, and the spoken word is found fast', () => {
  const t = transcript(9000); t.utterances.push({ id: 'long', from: 3700, to: 4000, voice: null, words: Array.from({ length: 700 }, (_, i) => ({ text: 'x', from: 3700 + i * 0.4, to: 3700.3 + i * 0.4, score: null, doubtful: false })) });
  const rows = rowsOf(t), words = rows.flatMap(r => (r.kind === 'words' ? r.words : [])); expect(words).toHaveLength(9700); expect(Math.max(...rows.map(r => (r.kind === 'words' ? r.words.length : 0)))).toBeLessThanOrEqual(MOST);
  for (const n of [0, 11, 12, 4321, 8999, 9100, 9699]) { const { row, word } = placeOf(rows, words[n].from + 0.1), r = rows[row]; expect(r.kind === 'words' && r.words[word]).toBe(words[n]); }
  expect(placeOf(rows, 3650)).toMatchObject({ word: -1 }); expect(lastBegun([], 5)).toBe(-1);
});
