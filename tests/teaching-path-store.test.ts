import { describe, expect, it } from 'vitest';
import { approvePath, emptyPath, listToLines, linesToList, saveDraft, type Stage } from '../src/teachingpath/path';
import { loadPath, pathKey, savePathLocal, type KV } from '../src/teachingpath/store';
const mem = (): KV & { data: Map<string, string> } => { const data = new Map<string, string>(); return { data, getItem: async k => data.get(k) ?? null, setItem: async (k, v) => { data.set(k, v); }, removeItem: async k => { data.delete(k); } }; };
const st: Stage[] = [{ name: 'Start', when: '', acts: ['Roll'], signs: ['Smiles'] }];
describe('teaching path device store (slice B2)', () => {
  it('TP-09 nothing saved gives an empty path for that batch', async () => { expect(await loadPath(mem(), 'a', 'b')).toEqual(emptyPath('b')); });
  it('TP-09 a saved draft and approved version come back after a restart', async () => {
    const kv = mem(); const p = approvePath(saveDraft(emptyPath('b'), st, 's'), new Date('2026-11-29T10:00:00Z')); await savePathLocal(kv, 'a', saveDraft(p, [{ ...st[0], name: 'Edited' }], 's'));
    const back = await loadPath(kv, 'a', 'b'); expect(back.versions).toHaveLength(1); expect(back.draft?.stages[0].name).toBe('Edited');
  });
  it('TP-10 paths are kept apart per academy and batch', async () => {
    const kv = mem(); await savePathLocal(kv, 'a', saveDraft(emptyPath('b1'), st, 's'));
    expect((await loadPath(kv, 'a', 'b2')).draft).toBeNull(); expect((await loadPath(kv, 'other', 'b1')).draft).toBeNull(); expect(pathKey('a', 'b1')).not.toBe(pathKey('a', 'b2'));
  });
  it('TP-11 damaged or tampered stored text is ignored, not trusted', async () => {
    const kv = mem(); kv.data.set(pathKey('a', 'b'), '{not json'); expect(await loadPath(kv, 'a', 'b')).toEqual(emptyPath('b'));
    kv.data.set(pathKey('a', 'b'), JSON.stringify({ batchId: 'b', draft: { stages: [{ name: 5 }], source: 's' }, versions: [] })); expect(await loadPath(kv, 'a', 'b')).toEqual(emptyPath('b'));
    kv.data.set(pathKey('a', 'b'), JSON.stringify({ batchId: 'OTHER', draft: null, versions: [] })); expect(await loadPath(kv, 'a', 'b')).toEqual(emptyPath('b'));
  });
  it('TP-11 a storage read failure is reported and never read as an empty path', async () => {
    const down: KV = { getItem: async () => { throw new Error('Session storage incomplete'); }, setItem: async () => {}, removeItem: async () => {} };
    await expect(loadPath(down, 'a', 'b')).rejects.toThrow(/unreadable/i);
  });
  it('TP-11 damaged text is kept aside before it can be overwritten; repeated or out-of-order version numbers are refused', async () => {
    const kv = mem(); kv.data.set(pathKey('a', 'b'), '{bad'); await loadPath(kv, 'a', 'b'); expect(kv.data.get(pathKey('a', 'b') + ':damaged')).toBe('{bad');
    const v = (n: number) => ({ version: n, stages: st, approvedAt: '2026-11-29T10:00:00Z' });
    kv.data.set(pathKey('a', 'c'), JSON.stringify({ batchId: 'c', draft: null, versions: [v(2), v(2)] })); expect((await loadPath(kv, 'a', 'c')).versions).toEqual([]);
  });
  it('TP-12 a storage failure on save is reported, not swallowed', async () => {
    const bad: KV = { getItem: async () => null, setItem: async () => { throw new Error('full'); }, removeItem: async () => {} };
    await expect(savePathLocal(bad, 'a', emptyPath('b'))).rejects.toThrow();
  });
  it('TP-13 one item per line: blank lines dropped, text trimmed', () => { expect(linesToList(' Roll \n\n Press ')).toEqual(['Roll', 'Press']); expect(listToLines(['a', 'b'])).toBe('a\nb'); });
});
