// The safe store of the phone takes only short values (about 2 KB); a sign-in is longer. CONTRACT.md, decision 14: a small store of the gate's own.
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { createStore, type Safe } from '../../../listener/gate/store';
import { borrowed, filesIn, importsOf, resolve } from './scan';

const KEY = 'listener.signin';
function safe() {
  const kept = new Map<string, string>(), stop = { after: Infinity }; let n = 0; const count = () => { if (++n > stop.after) throw new Error('the phone closed the app'); };
  const driver: Safe = {
    getItem: async k => kept.get(k) ?? null, removeItem: async k => { count(); kept.delete(k); },
    setItem: async (k, v) => { count(); if (!/^[\w.-]+$/.test(k)) throw new Error('key'); if (new TextEncoder().encode(v).length > 2048) throw new Error('too long'); kept.set(k, v); },
  };
  return { driver, kept, closeAfter: (writes: number) => { n = 0; stop.after = writes; } };
}
const long = (letter: string, n = 7000) => JSON.stringify({ a: letter.repeat(n), r: 'é मीरा "x"' });

it('keeps a long sign-in and gives it back whole, also after a restart', async () => { const s = safe(); await createStore(s.driver).setItem(KEY, long('a')); expect(await createStore(s.driver).getItem(KEY)).toBe(long('a')); expect(await createStore(s.driver).getItem('other')).toBeNull(); });
it('a shorter one after a longer one, and an empty one', async () => { const s = safe(), t = createStore(s.driver); for (const v of [long('a'), long('b', 10), '', long('c')]) { await t.setItem(KEY, v); expect(await t.getItem(KEY)).toBe(v); } });
it('signing out leaves nothing at all behind, also what an interrupted writing left', async () => {
  const s = safe(), t = createStore(s.driver); await t.setItem(KEY, long('a')); s.closeAfter(3); await expect(t.setItem(KEY, long('b', 20_000))).rejects.toThrow(); s.closeAfter(Infinity); await createStore(s.driver).removeItem(KEY); expect([...s.kept]).toEqual([]);
});
it('closed in the middle at any moment: the old one or the new one, never a mixture', async () => {
  for (let after = 0; after < 40; after++) { const s = safe(); await createStore(s.driver).setItem(KEY, long('a')); s.closeAfter(after); await createStore(s.driver).setItem(KEY, long('b', 9000)).catch(() => undefined); expect([long('a'), long('b', 9000)]).toContain(await createStore(s.driver).getItem(KEY)); }
});
it('spoilt or half gone: nothing, so the person signs in again', async () => { const s = safe(), t = createStore(s.driver); s.kept.set(KEY, 'x'); expect(await t.getItem(KEY)).toBeNull(); await t.setItem(KEY, long('a')); const piece = [...s.kept.keys()].find(k => k !== KEY)!; s.kept.delete(piece); expect(await t.getItem(KEY)).toBeNull(); });

it('nothing in listener/ takes anything from src/, not even by way of another file', () => {
  const all = filesIn('listener').filter(f => /\.tsx?$/.test(f)), taken = [...all, ...borrowed(all, '-').files]; expect(all).toContain('listener/gate/index.ts');
  expect(taken.flatMap(f => importsOf(readFileSync(f, 'utf8'), f).filter(i => i.startsWith('.')).map(i => resolve(f, i) ?? '').filter(p => p.startsWith('src/')).map(p => `${f} takes ${p}`))).toEqual([]);
});
