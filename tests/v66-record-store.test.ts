// V6.6 section 5: what stays on the phone. Only sound (and a chosen PDF) and one unfinished draft of each sheet, only the signed-in coach's; 24 hours and 30 days are really done; no video and no photo can get in.
// The rules, on a shelf in memory. The browser's own store, a closed tab, a full phone and a private window: testing/v6/phone-store.spec.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DAY_MS, KEPT_MS, UNFINISHED_MS, memoryShelf, phoneStore, PhoneError, type Shelf } from '../src/v6/record/store';
import { startTidy } from '../src/v6/record/store/tidy';

let shelf: ReturnType<typeof memoryShelf>, now: number, store: ReturnType<typeof phoneStore>; const T0 = 1_800_000_000_000, sound = (text = 'a') => new Blob([text], { type: 'audio/webm' }), why = (p: Promise<unknown>) => p.then(() => 'kept', (e: PhoneError) => e.why);
beforeEach(() => { shelf = memoryShelf(); now = T0; store = phoneStore(shelf, () => now); });
/** Things and sounds; the marks of who left hold an id and a time only. */
const left = () => [[...shelf.all.values()].filter(r => r.kind !== 'left').length, shelf.bytes.size];

describe('kept sound', () => {
  it('is there for the coach who kept it, for 30 days, and then it is gone from the store itself, bytes too', async () => {
    await store.keep('ana', 'r1', sound('la la'), 12, 'warm-up.mp3'); const back = await store.sound('ana', 'r1'); expect([await back!.blob.text(), back!.blob.type, back!.seconds, back!.name, back!.until]).toEqual(['la la', 'audio/webm', 12, 'warm-up.mp3', T0 + KEPT_MS]);
    now += KEPT_MS - 1; await store.sweep(); expect(left()).toEqual([1, 1]); now += 1; expect(await store.sound('ana', 'r1')).toBeNull(); expect(await store.kept('ana')).toEqual([]); await store.sweep(); expect(left()).toEqual([0, 0]); expect(KEPT_MS).toBe(30 * DAY_MS);
  });
  it('a clock moved by 25 hours takes the draft and leaves the sound; by 31 days takes both', async () => {
    await store.keep('ana', 'r1', sound(), 1); await store.saveDraft('ana', 'review', { words: 'x' }, [{ id: 's', blob: sound(), seconds: 1 }]); now = T0 + 25 * 3_600_000; await store.sweep(); expect([...shelf.all.keys()]).toEqual(['sound|ana|r1']); expect(shelf.bytes.size).toBe(1); now = T0 + 31 * DAY_MS; await store.sweep(); expect(left()).toEqual([0, 0]);
  });
  it('kept while the clock stood a year ahead: 30 days from the day it is noticed, not a year', async () => { now = T0 + 365 * DAY_MS; await store.keep('ana', 'r1', sound(), 1); now = T0; expect(await store.sweep()).toBe(T0 + KEPT_MS); now += KEPT_MS; await store.sweep(); expect(left()).toEqual([0, 0]); });
  it('a PDF the coach chose stays like sound; a video, a photo or anything else is refused and says why', async () => {
    await store.keep('ana', 'p', new Blob(['%PDF'], { type: 'application/pdf' }), 0); for (const type of ['video/webm', 'image/jpeg', '', 'text/html']) expect(await why(store.keep('ana', 'v', new Blob(['x'], { type }), 1))).toBe('kind'); expect((await store.kept('ana')).map(k => k.type)).toEqual(['application/pdf']);
  });
  it('removed is removed, by its own coach only', async () => { await store.keep('ana', 'r1', sound(), 1); await store.remove('ben', 'r1'); expect(left()).toEqual([1, 1]); await store.remove('ana', 'r1'); expect(left()).toEqual([0, 0]); });
  it('the list says what is there, newest first, without a single sound being loaded', async () => {
    const loads = vi.spyOn(shelf, 'sounds'); await store.keep('ana', 'r1', sound('abc'), 3); now += 5; await store.keep('ana', 'r2', sound(), 4); await store.keep('ben', 'r3', sound(), 5); await store.sweep(); await store.any('ana');
    expect((await store.kept('ana')).map(k => [k.id, k.seconds, k.bytes, k.until])).toEqual([['r2', 4, 1, T0 + 5 + KEPT_MS], ['r1', 3, 3, T0 + KEPT_MS]]); expect(loads).not.toHaveBeenCalled();
  });
});
describe('the unfinished draft', () => {
  const words = { words: 'Aarav balanced', mode: 'audio' };
  it('is one for each coach and sheet, with its sound, and is gone after 24 hours', async () => {
    await store.saveDraft('ana', 'record', words, [{ id: 'r1', blob: sound('hm'), seconds: 3 }]); await store.saveDraft('ana', 'review', { x: 1 }, []); const d = await store.draft<typeof words>('ana', 'record'); expect([d!.data, d!.at, d!.sounds.length, await d!.sounds[0]!.blob.text()]).toEqual([words, T0, 1, 'hm']); expect(await store.draft('ben', 'record')).toBeNull();
    await store.saveDraft('ana', 'record', { ...words, words: 'more' }, []); expect(left()).toEqual([2, 0]); expect((await store.draft<typeof words>('ana', 'record'))!.data.words).toBe('more'); now += UNFINISHED_MS; expect(await store.draft('ana', 'record')).toBeNull(); await store.sweep(); expect(left()).toEqual([0, 0]); expect(UNFINISHED_MS).toBe(DAY_MS);
  });
  it('a coach with two academies has one for each: beginning one leaves the other with its sound, and signing out takes both', async () => {
    const s = [{ id: 'x', blob: sound('one'), seconds: 1 }]; for (const sheet of ['record', 'review'] as const) { await store.saveDraft('ana', `${sheet} a1`, 1, s); await store.saveDraft('ana', `${sheet} a2`, 2, []); await store.dropDraft('ana', `${sheet} a2`); expect(await (await store.draft('ana', `${sheet} a1`))!.sounds[0]!.blob.text()).toBe('one'); expect(await store.draft('ana', sheet)).toBeNull(); }
    expect(left()).toEqual([2, 2]); await store.wipe('ana'); expect(left()).toEqual([0, 0]);
  });
  it('24 hours count from when it was begun, not from the last word; a new one has its own', async () => {
    await store.saveDraft('ana', 'record', words, []); now += UNFINISHED_MS - 1000; await store.saveDraft('ana', 'record', words, []); now += 1000; expect(await store.draft('ana', 'record')).toBeNull(); await store.saveDraft('ana', 'record', words, [{ id: 'n', blob: sound(), seconds: 1 }]); expect((await store.draft('ana', 'record'))!.at).toBe(now); await store.dropDraft('ana', 'record'); expect(left()).toEqual([0, 0]);
  });
  it('typing on does not write the sound again', async () => { const s = [{ id: 'r1', blob: sound(), seconds: 3 }], reads = vi.spyOn(s[0]!.blob, 'arrayBuffer'); await store.saveDraft('ana', 'record', words, s); await store.saveDraft('ana', 'record', { words: 'b' }, s); await store.saveDraft('ana', 'record', { words: 'c' }, s); expect(reads).toHaveBeenCalledTimes(1); expect((await store.draft('ana', 'record'))!.sounds).toHaveLength(1); });
  it('a recording that went on under the same id is written again, whole', async () => { await store.saveDraft('ana', 'record', 1, [{ id: 'r', blob: sound('a'), seconds: 1 }]); await store.saveDraft('ana', 'record', 2, [{ id: 'r', blob: sound('abc'), seconds: 9 }]); expect(await (await store.draft('ana', 'record'))!.sounds[0]!.blob.text()).toBe('abc'); });
  it('another window dropped the draft between: a save that stands on its sound says so, and leaves no row without it', async () => { const s = [{ id: 'r', blob: sound(), seconds: 1 }]; await store.saveDraft('ana', 'record', 1, s); const change = shelf.change; shelf.change = async w => { shelf.change = change; shelf.all.clear(); shelf.bytes.clear(); return change(w); }; expect(await why(store.saveDraft('ana', 'record', 2, s))).toBe('failed'); expect(left()).toEqual([0, 0]); });
  it('of many saves at once the last words win, and a draft dropped after them stays gone', async () => { void store.saveDraft('ana', 'record', 1, [{ id: 'r1', blob: sound(), seconds: 3 }]); void store.saveDraft('ana', 'record', 2, []); await store.saveDraft('ana', 'record', 3, []); expect((await store.draft('ana', 'record'))!.data).toBe(3); void store.saveDraft('ana', 'record', 4, []); await store.dropDraft('ana', 'record'); expect(left()).toEqual([0, 0]); });
  it('a video or photo in a draft is refused, also hidden among the words; words that only look like it are not', async () => {
    expect(await why(store.saveDraft('ana', 'record', words, [{ id: 'v', blob: new Blob(['x'], { type: 'video/mp4' }), seconds: 1 }]))).toBe('kind'); for (const hidden of [new Blob(['x']), new Uint8Array(2), 'data:image/png;base64,AA', ' <img src="data:image/svg+xml;charset=utf-8,x">', 'blob:https://x/1']) expect(await why(store.saveDraft('ana', 'record', { deep: [{ film: hidden }] }, []))).toBe('kind'); const round: any = {}; round.me = round; expect(await why(store.saveDraft('ana', 'record', round, []))).toBe('kind'); expect(left()).toEqual([0, 0]);
    expect(await why(store.saveDraft('ana', 'record', { words: 'data: ten throws' }, []))).toBe('kept');
  });
});
describe('two coaches on one phone, and leaving', () => {
  it('nobody hears or lists the other’s; signing out takes only the own things', async () => {
    await store.keep('ana', 'same', sound('ana'), 1); await store.keep('ben', 'same', sound('ben'), 1); expect(await (await store.sound('ben', 'same'))!.blob.text()).toBe('ben'); expect(await (await store.sound('ana', 'same'))!.blob.text()).toBe('ana'); expect([await store.any('ana'), await store.any('cid'), await store.any()]).toEqual([true, false, true]);
    await store.wipe('ana'); expect([...shelf.all.values()].filter(r => r.kind !== 'left').map(r => r.owner)).toEqual(['ben']); expect(shelf.all.get('left|ana')).toEqual({ key: 'left|ana', owner: 'ana', kind: 'left', at: T0, parts: [] }); expect(shelf.bytes.size).toBe(1); await store.wipe(); expect(left()).toEqual([0, 0]);
  });
  it('another coach signing in takes what the last one left', async () => { await store.keep('ana', 'r1', sound(), 1); await store.saveDraft('ana', 'review', {}, []); await store.only('ana'); expect(shelf.all.size).toBe(2); await store.only('ben'); expect(left()).toEqual([0, 0]); });
  it('a save of somebody who signed out is refused, begun before or after, until they come again', async () => {
    const slow = () => { const b = sound(); let go = () => {}; b.arrayBuffer = () => new Promise(ok => { go = () => ok(new ArrayBuffer(3)); }); return { b, go: () => go() }; }, held = store.of('ana'); store.arrive('ana');
    const one = slow(), first = why(held.keep('r1', one.b, 1)), two = slow(), second = why(held.saveDraft('record', {}, [{ id: 'x', blob: two.b, seconds: 1 }])); await new Promise(r => setTimeout(r)); await store.wipe('ana'); one.go(); two.go(); expect([await first, await second]).toEqual(['signed-out', 'signed-out']);
    now += 10; expect([await why(held.keep('r1', sound(), 1)), await why(held.saveDraft('record', {}, []))]).toEqual(['signed-out', 'signed-out']); store.arrive('ben'); await store.only('ben'); expect(await why(held.keep('r1', sound(), 1))).toBe('signed-out'); expect(left()).toEqual([0, 0]);
    store.arrive('ana'); expect(await why(held.keep('r1', sound(), 1))).toBe('kept'); await store.only('ana'); expect([...shelf.all.keys()]).toEqual(['sound|ana|r1']);
  });
  it('signed out in one window: another window that still shows this coach cannot put anything back, also when nobody knew who it was', async () => {
    const other = phoneStore(shelf, () => now); store.arrive('ana'); other.arrive('ana'); now += 10; await store.wipe('ana'); now += 10; expect([await why(other.keep('ana', 'r', sound(), 1)), await why(other.saveDraft('ana', 'review', {}, []))]).toEqual(['signed-out', 'signed-out']); store.arrive('ana'); await store.only('ana'); expect(await why(other.keep('ana', 'r', sound(), 1))).toBe('kept');
    now += 10; await store.wipe(); expect(await why(other.keep('ana', 'r', sound(), 1))).toBe('signed-out'); expect(left()).toEqual([0, 0]);
  });
  it('without a coach a save is refused as an answer, never thrown at the screen', async () => { let p!: Promise<void>; expect(() => { p = store.of('').saveDraft('record', {}, []); }).not.toThrow(); expect(await why(p)).toBe('signed-out'); expect(await why(store.keep('', 'r', sound(), 1))).toBe('signed-out'); });
  it('what ran out counts as nothing', async () => { await store.keep('ana', 'r1', sound(), 1); now += KEPT_MS; expect(await store.any('ana')).toBe(false); });
});
describe('a phone that will not', () => {
  const broken = (w: 'blocked' | 'failed' | 'full'): Shelf => { const no = async () => { throw new PhoneError(w); }; return { rows: no, sounds: no, change: no }; };
  it('no store at all: nothing is there, nothing is asked at sign-out, and keeping says it could not', async () => { const s = phoneStore(broken('blocked')); expect([await s.can(), await s.any('ana'), await s.sound('ana', 'x'), await s.kept('ana'), await s.draft('ana', 'record'), await s.sweep()]).toEqual([false, false, null, [], null, null]); await s.wipe('ana'); await s.only('ana'); await s.remove('ana', 'x'); s.arrive('ana'); expect([await why(s.keep('ana', 'x', sound(), 1)), await why(s.saveDraft('ana', 'record', {}, []))]).toEqual(['blocked', 'blocked']); });
  it('a store that fails: screens go on, but sign-out hears it, and so does whoever deletes', async () => { const s = phoneStore(broken('failed')); expect([await s.sound('ana', 'x'), await s.kept('ana'), await s.sweep()]).toEqual([null, [], null]); expect([await why(s.any('ana')), await why(s.wipe('ana')), await why(s.remove('ana', 'x'))]).toEqual(['failed', 'failed', 'failed']); });
  it('full: says so, and what was there stays', async () => { await store.keep('ana', 'r1', sound(), 1); const change = shelf.change; shelf.change = async () => { throw new PhoneError('full'); }; expect(await why(store.keep('ana', 'r2', sound(), 1))).toBe('full'); shelf.change = change; expect((await store.kept('ana')).map(k => k.id)).toEqual(['r1']); });
});
describe('while the app stays open', () => {
  beforeEach(() => { vi.useFakeTimers({ now: T0 }); store = phoneStore(shelf); }); afterEach(() => { vi.useRealTimers(); });
  it('nothing happens before the first screen had its time; then the other coach’s things go, and each thing goes the minute it runs out', async () => {
    await store.keep('ben', 'b', sound(), 1); await store.saveDraft('ana', 'record', {}, []); await store.keep('ana', 'k', sound(), 1); const looks = vi.spyOn(shelf, 'rows'), stop = startTidy(store, 'ana'); await vi.advanceTimersByTimeAsync(1_000); expect(looks).not.toHaveBeenCalled(); expect(shelf.all.size).toBe(3);
    await vi.advanceTimersByTimeAsync(1_000); expect(shelf.all.size).toBe(2); await vi.advanceTimersByTimeAsync(DAY_MS - 3_000); expect(shelf.all.size).toBe(2); await vi.advanceTimersByTimeAsync(3_000); expect([...shelf.all.keys()]).toEqual(['sound|ana|k']); await vi.advanceTimersByTimeAsync(29 * DAY_MS + 2_000); expect(left()).toEqual([0, 0]); stop(); looks.mockClear(); await vi.advanceTimersByTimeAsync(DAY_MS); expect(looks).not.toHaveBeenCalled();
  });
  it('coming back to the app looks at once, a failed look at the other coach’s things is tried again, and nothing goes on after stopping', async () => {
    const page = new EventTarget() as EventTarget & { hidden: boolean }; page.hidden = false; vi.stubGlobal('document', page); const only = vi.spyOn(store, 'only').mockRejectedValueOnce(new Error('busy')), sweep = vi.spyOn(store, 'sweep'), back = async () => { page.dispatchEvent(new Event('visibilitychange')); await vi.advanceTimersByTimeAsync(0); };
    const stop = startTidy(store, 'ana'); await vi.advanceTimersByTimeAsync(2_000); expect([only.mock.calls.length, sweep.mock.calls.length]).toEqual([1, 1]); await back(); await back(); expect([only.mock.calls.length, sweep.mock.calls.length]).toEqual([2, 3]); page.hidden = true; await back(); expect(sweep).toHaveBeenCalledTimes(3);
    page.hidden = false; page.dispatchEvent(new Event('visibilitychange')); stop(); await vi.advanceTimersByTimeAsync(DAY_MS); const n = sweep.mock.calls.length; expect(n).toBeLessThanOrEqual(4); await back(); await vi.advanceTimersByTimeAsync(DAY_MS); expect(sweep).toHaveBeenCalledTimes(n); expect(vi.getTimerCount()).toBe(0); vi.unstubAllGlobals();
  });
});
it('leaves the browser’s small stores and the app’s caches alone', async () => { const { readFileSync, readdirSync } = await import('node:fs'); for (const f of readdirSync('src/v6/record/store')) expect(readFileSync(`src/v6/record/store/${f}`, 'utf8').replace(/\/\/.*|\/\*[^]*?\*\//g, ''), f).not.toMatch(/localStorage|sessionStorage|deviceStorage|\bcaches\b|serviceWorker/); });
describe('a draft that moves to another place', () => {
  const HOUR = 3_600_000, sound = { id: 'x', seconds: 3, blob: new Blob(['s'], { type: 'audio/webm' }) }, world = () => { const clock = { now: 100 * HOUR }, shelf = memoryShelf(); return { clock, shelf, store: phoneStore(shelf, () => clock.now) }; };
  it('after 20 hours: gone 4 hours later, with its bytes', async () => {
    const { clock, shelf, store } = world(), begun = clock.now; clock.now += 20 * HOUR; await store.of('u1').saveDraft('review b', 'x', [sound], begun); expect((await store.draft('u1', 'review b'))?.at).toBe(begun);
    clock.now += 4 * HOUR; expect(await store.draft('u1', 'review b')).toBeNull(); await store.sweep(); expect(await shelf.rows()).toEqual([]); expect(await shelf.sounds(['draft|u1|review b|x'])).toEqual([undefined]);
  });
  it('a time to come counts as now', async () => { const { clock, store } = world(); await store.saveDraft('u1', 'review b', 'x', [], clock.now + HOUR); expect((await store.draft('u1', 'review b'))?.at).toBe(clock.now); });
  it('a younger row there takes the older time, an older one keeps its own', async () => { const { clock, store } = world(), begun = clock.now - 20 * HOUR; await store.saveDraft('u1', 'review b', 'x', []); await store.saveDraft('u1', 'review b', 'y', [], begun); expect((await store.draft('u1', 'review b'))?.at).toBe(begun); await store.saveDraft('u1', 'review b', 'z', [], clock.now); await store.saveDraft('u1', 'review b', 'z', []); expect((await store.draft('u1', 'review b'))?.at).toBe(begun); });
  it('24 hours ago: refused, and nothing is left', async () => { const { clock, shelf, store } = world(); await expect(store.saveDraft('u1', 'review b', 'x', [sound], clock.now - 24 * HOUR)).rejects.toMatchObject({ why: 'failed' }); expect(await shelf.rows()).toEqual([]); expect(await shelf.sounds(['draft|u1|review b|x'])).toEqual([undefined]); });
});
