// QA-DEF-13390: a screen read a moment ago is shown again without a connection. In memory only, for the coach who read it.
import { beforeEach, expect, it, vi } from 'vitest';
import { createSeen, lostConnection } from '../src/v6/shell/seenStore';

let online = true, seen: ReturnType<typeof createSeen>;
const lost = () => new TypeError('Failed to fetch'), read = <T,>(v: T) => vi.fn(async () => v), fail = (e: unknown) => vi.fn(async () => { throw e; });
beforeEach(() => { online = true; seen = createSeen({ online: () => online }); });

it('with a connection every opening reads again', async () => { expect(await seen.read('a', read(1))).toBe(1); expect(await seen.read('a', read(2))).toBe(2); expect(seen.stale()).toBe(false); });
it('without one, what was read is there at once, and nothing is asked', async () => { await seen.read('a', read(1)); online = false; const ask = read(2); expect(await seen.read('a', ask)).toBe(1); expect(ask).not.toHaveBeenCalled(); expect(seen.stale()).toBe(true); });
it('never read: the failure is said', async () => { online = false; await expect(seen.read('a', fail(lost()))).rejects.toThrow('Failed to fetch'); });
it('never read, and the screen asks for its answer at once: no waiting for a request that cannot arrive (QA-DEF-14006)', async () => { online = false; const ask = read(2); const e = await seen.read('a', ask, { atOnce: true }).catch(x => x); expect(lostConnection(e)).toBe(true); expect(ask).not.toHaveBeenCalled(); online = true; expect(await seen.read('a', ask, { atOnce: true })).toBe(2); });
it('a phone that cannot say it is offline: a lost request shows what was read, and the screens know', async () => { await seen.read('a', read(1)); for (const e of [lost(), new Error('Network request failed'), { message: 'TypeError: Failed to fetch', code: '' }, Object.assign(new Error('The operation was aborted'), { name: 'AbortError' })]) expect(await seen.read('a', fail(e))).toBe(1); expect(seen.stale()).toBe(true); await seen.read('a', read(3)); expect(seen.stale()).toBe(false); });
it('an answer of the server is never hidden: no permission, or a server that is broken', async () => { await seen.read('a', read(1)); for (const e of [{ code: '42501', message: 'no' }, { message: 'Fictional failure' }]) await expect(seen.read('a', fail(e))).rejects.toBe(e); });
it('a database that took too long answered: that is a fault of the server, whatever its words', async () => { await seen.read('a', read(1)); const e = { code: '57014', message: 'canceling statement due to statement timeout' }; await expect(seen.read('a', fail(e))).rejects.toBe(e); });
it('two reads on one screen: while one shows what was read before, a fresh other one does not hide that', async () => { await seen.read('a', read(1)); await seen.read('a', fail(lost())); await seen.read('b', read(2)); expect(seen.stale()).toBe(true); await seen.read('a', read(3)); expect(seen.stale()).toBe(false); });
it('changed while it was being read: that older answer is shown once but not kept', async () => { let answer = (_: number) => {}; const slow = seen.read('a', () => new Promise<number>(r => { answer = r; })); seen.drop('a'); answer(1); expect(await slow).toBe(1); await expect(seen.read('a', fail(lost()))).rejects.toThrow(); });
it('a screen with a memory of its own says the same: a read that failed while something is shown, until it is read again', () => { seen.missed('people'); expect(seen.stale()).toBe(true); seen.got('people'); expect(seen.stale()).toBe(false); });
it('a fee was saved: every answer about fees is out of date, the others are not', async () => { await seen.read('fees a', read(1)); await seen.read('fees b', read(1)); await seen.read('week', read(1)); seen.dropAll('fees '); await expect(seen.read('fees a', fail(lost()))).rejects.toThrow(); await expect(seen.read('fees b', fail(lost()))).rejects.toThrow(); expect(await seen.read('week', fail(lost()))).toBe(1); });
it('a fee was saved while the fees were being read for the first time: that answer is not kept', async () => { let answer = (_: number) => {}; const slow = seen.read('fees a', () => new Promise<number>(r => { answer = r; })); seen.dropAll('fees '); answer(1); await slow; await expect(seen.read('fees a', fail(lost()))).rejects.toThrow(); });
it('what is kept can be made careful without being lost, and a read that began before is not kept', async () => { await seen.read('today a', read(1)); let answer = (_: number) => {}; const slow = seen.read('today a', () => new Promise<number>(r => { answer = r; })); seen.change<number>('today ', n => n + 10); answer(2); await slow; expect(await seen.read('today a', fail(lost()))).toBe(11); });
it('signing out empties it, also for a read that was still on its way', async () => {
  let answer = (_: number) => {}; await seen.read('a', read(1)); const late = seen.read('b', () => new Promise<number>(r => { answer = r; })); const gone = vi.fn(); seen.onForget(gone); seen.forget(); answer(5); await late; online = false; expect(gone).toHaveBeenCalledTimes(1);
  await expect(seen.read('a', fail(lost()))).rejects.toThrow(); await expect(seen.read('b', fail(lost()))).rejects.toThrow(); expect(seen.stale()).toBe(false);
});
it('nothing is written to the device', async () => { const { readFileSync } = await import('node:fs'); for (const f of ['seenStore.ts', 'seen.ts']) expect(readFileSync(`src/v6/shell/${f}`, 'utf8')).not.toMatch(/deviceStorage|localStorage|sessionStorage|SecureStore/); });
it('a screen that opens again may show at once what was read; nothing after a change, for another key, or once signed out', async () => {
  await seen.read('today a', read(1)); expect(seen.peek('today a')).toBe(1); expect(seen.peek('today b')).toBeUndefined(); seen.change<number>('today ', n => n + 1); expect(seen.peek('today a')).toBe(2);
  seen.dropAll('today '); expect(seen.peek('today a')).toBeUndefined(); await seen.read('today a', read(3)); seen.forget(); expect(seen.peek('today a')).toBeUndefined();
});
