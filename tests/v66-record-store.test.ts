// V6.6 section 5: what stays on the phone. Only sound (and a chosen PDF) and one unfinished draft, only the signed-in coach's; 24 hours and 30 days are really done; no video and no photo can get in.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DAY_MS, UNFINISHED_MS, KEPT_MS, phoneStore, type PhoneRow, type Rows } from '../src/v6/record/store';

const memory = (): Rows & { all: Map<string, PhoneRow> } => { const all = new Map<string, PhoneRow>(); return { all, get: async k => all.get(k), put: async r => { all.set(r.key, r); }, drop: async ks => { ks.forEach(k => all.delete(k)); }, list: async () => [...all.values()] }; };
let rows: ReturnType<typeof memory>, now: number, store: ReturnType<typeof phoneStore>; const sound = new Blob(['a'], { type: 'audio/webm' });
beforeEach(() => { rows = memory(); now = 1_800_000_000_000; store = phoneStore(() => rows, () => now); });

describe('kept sound', () => {
  it('is there for the coach who kept it, for 30 days, and then it is gone from the store itself', async () => {
    await store.keep('ana', 'r1', sound, 12); expect((await store.sound('ana', 'r1'))?.blob).toBe(sound); expect(await store.sound('ben', 'r1')).toBeNull();
    now += KEPT_MS - 1; await store.sweep(); expect(rows.all.size).toBe(1); now += 1; expect(await store.sound('ana', 'r1')).toBeNull(); await store.sweep(); expect(rows.all.size).toBe(0); expect(KEPT_MS).toBe(30 * DAY_MS);
  });
  it('a PDF the coach chose stays like sound; a video or a photo is refused, whatever it calls itself', async () => {
    await store.keep('ana', 'p', new Blob(['%PDF'], { type: 'application/pdf' }), 0); for (const type of ['video/webm', 'image/jpeg', '', 'text/html']) await expect(store.keep('ana', 'v', new Blob(['x'], { type }), 1)).rejects.toThrow(); expect([...rows.all.values()].map(r => r.blob?.type)).toEqual(['application/pdf']);
  });
  it('removed is removed', async () => { await store.keep('ana', 'r1', sound, 1); await store.remove('ben', 'r1'); expect(rows.all.size).toBe(1); await store.remove('ana', 'r1'); expect(rows.all.size).toBe(0); });
  it('says how long it still stays', async () => { await store.keep('ana', 'r1', sound, 1); expect((await store.sound('ana', 'r1'))?.until).toBe(now + KEPT_MS); });
});
describe('the unfinished draft', () => {
  const draft = { words: 'Aarav balanced', mode: 'audio' };
  it('is one for each coach and sheet, with its sound, and is gone after 24 hours', async () => {
    await store.saveDraft('ana', 'record', draft, [{ id: 'r1', blob: sound, seconds: 3 }]); await store.saveDraft('ana', 'record', { ...draft, words: 'more' }, []); await store.saveDraft('ana', 'review', { x: 1 }, []);
    expect((await store.draft<typeof draft>('ana', 'record'))?.data.words).toBe('more'); expect(await store.draft('ben', 'record')).toBeNull(); expect(rows.all.size).toBe(2);
    now += UNFINISHED_MS; expect(await store.draft('ana', 'record')).toBeNull(); await store.sweep(); expect(rows.all.size).toBe(0); expect(UNFINISHED_MS).toBe(DAY_MS);
  });
  it('24 hours count from when it was begun, not from the last word', async () => { await store.saveDraft('ana', 'record', draft, []); now += UNFINISHED_MS - 1000; await store.saveDraft('ana', 'record', draft, []); now += 1000; expect(await store.draft('ana', 'record')).toBeNull(); });
  it('a new one after the old one was dropped or ran out has its own 24 hours', async () => { await store.saveDraft('ana', 'record', draft, []); await store.dropDraft('ana', 'record'); now += 5000; await store.saveDraft('ana', 'record', draft, []); now += UNFINISHED_MS - 5000; expect(await store.draft('ana', 'record')).not.toBeNull(); now += 5000; await store.saveDraft('ana', 'record', draft, []); expect(await store.draft('ana', 'record')).not.toBeNull(); });
  it('a video or photo in a draft is refused, also hidden among the words', async () => {
    await expect(store.saveDraft('ana', 'record', draft, [{ id: 'v', blob: new Blob(['x'], { type: 'video/mp4' }), seconds: 1 }])).rejects.toThrow(); await expect(store.saveDraft('ana', 'record', { film: new Blob(['x'], { type: 'image/png' }) }, [])).rejects.toThrow(); expect(rows.all.size).toBe(0);
  });
});
describe('leaving', () => {
  it('knows whether something is there, and signing out deletes only the own things', async () => { expect(await store.any('ana')).toBe(false); await store.keep('ana', 'r1', sound, 1); await store.saveDraft('ben', 'record', {}, []); expect([await store.any('ana'), await store.any('ben'), await store.any()]).toEqual([true, true, true]); await store.wipe('ana'); expect([...rows.all.values()].map(r => r.owner)).toEqual(['ben']); await store.wipe(); expect(rows.all.size).toBe(0); });
  it('what ran out counts as nothing', async () => { await store.keep('ana', 'r1', sound, 1); now += KEPT_MS; expect(await store.any('ana')).toBe(false); });
  it('a phone without this store: reading says nothing is there, keeping says it could not', async () => { const none = phoneStore(() => { throw new Error('no store'); }, () => now); expect([await none.any('ana'), await none.sound('ana', 'x'), await none.draft('ana', 'record')]).toEqual([false, null, null]); await none.sweep(); await none.wipe('ana'); await expect(none.keep('ana', 'x', sound, 1)).rejects.toThrow('no store'); });
});
it('leaves the browser’s small store and the app’s caches alone', async () => { const { readFileSync, readdirSync } = await import('node:fs'); for (const f of (readdirSync('src/v6/record', { recursive: true }) as string[]).filter(x => /\.tsx?$/.test(x))) if (f !== 'prefs.ts') expect(readFileSync(`src/v6/record/${f}`, 'utf8').replace(/\/\/.*|\/\*[^]*?\*\//g, ''), f).not.toMatch(/localStorage|sessionStorage|deviceStorage|\bcaches\b/); void vi; });
