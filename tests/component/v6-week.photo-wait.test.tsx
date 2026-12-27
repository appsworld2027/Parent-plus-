// @vitest-environment happy-dom
// QA-DEF-14984: the photo reader refuses for ten seconds after a photo, with the same answer as after the day's ten. The app waits those seconds out and says "today's limit" only when it is so. Fictional data only.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
const h = vi.hoisted(() => ({ invoke: null as unknown as (fn: string) => Promise<{ data?: unknown; error?: unknown }> }));
vi.mock('../../src/auth/client', () => ({ supabase: { functions: { invoke: (fn: string) => h.invoke(fn) } } }));
import { scanRoster } from '../../src/onboarding/service';
import { hearVoice, seePhoto } from '../../src/v6/week/service';

/** The server's own rule (reserve_roster_scan): ten seconds between two photos, ten a day; a refusal counts for nothing. */
const server = (used = 0, last = -Infinity, takes = 1500) => { const s = { used, asked: [] as number[], code: '' };
  h.invoke = async () => { s.asked.push(Date.now()); const no = (code: string) => ({ error: { context: { json: async () => ({ code }) } } }); if (s.code) return no(s.code); if (s.used >= 10 || Date.now() - last < 10_000) return no('LIMIT'); s.used++; last = Date.now(); await new Promise(ok => setTimeout(ok, takes)); return { data: { students: [], warnings: [], rawLines: ['Beginners Monday 4 PM'] } }; }; return s; };
let n = 0, a = '';
beforeEach(() => { vi.useFakeTimers({ now: new Date('2026-12-25T06:00:00Z') }); a = `academy-${++n}`; vi.stubGlobal('fetch', async () => new Response(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });
const run = async <T,>(job: Promise<T>, ms: number) => { let out: T | 'waits' = 'waits'; void job.then(v => { out = v; }); await vi.advanceTimersByTimeAsync(ms); return out; }, WORDS = { words: 'Beginners Monday 4 PM' };

test('a photo sent again at once waits out the ten seconds and is read', async () => {
  const s = server(); expect(await run(seePhoto(a, 'blob:1'), 2000)).toEqual(WORDS); const again = seePhoto(a, 'blob:2'); expect(await run(again, 5000)).toBe('waits'); expect(s.asked).toHaveLength(1); expect(await run(again, 8000)).toEqual(WORDS); expect(s.asked).toHaveLength(2);
  await vi.advanceTimersByTimeAsync(20_000); expect(await run(seePhoto(a, 'blob:3'), 1600)).toEqual(WORDS); // no wait when the seconds are over
});
test('closed, or another way chosen, while it waits: the photo is never sent', async () => {
  const s = server(); let here = true; await run(seePhoto(a, 'blob:1'), 2000); const again = seePhoto(a, 'blob:2', () => here); await vi.advanceTimersByTimeAsync(3000); here = false; expect(await run(again, 20_000)).not.toEqual(WORDS); expect(s.asked).toHaveLength(1);
});
test('a photo of the list of students counts too, and so does one of which this page knows nothing', async () => {
  let s = server(); await run(scanRoster(a, 'blob:1'), 2000); expect(await run(seePhoto(a, 'blob:2'), 13_000)).toEqual(WORDS); expect(s.asked).toHaveLength(2);
  a += 'x'; s = server(1, Date.now() - 3000); expect(await run(seePhoto(a, 'blob:3'), 13_000)).toEqual(WORDS); expect(s.asked).toHaveLength(2);
});
test('the day’s ten are used: it is said, after one more try; then at once for the rest of that day', async () => {
  const s = server(10); expect(await run(seePhoto(a, 'blob:1'), 12_000)).toEqual({ problem: 'limit' }); expect(s.asked).toHaveLength(2); expect(await run(seePhoto(a, 'blob:1'), 10)).toEqual({ problem: 'limit' }); expect(s.asked).toHaveLength(3);
});
test('the month’s limit is not called today’s, for a photo and for a recording', async () => {
  server().code = 'LIMIT_MONTH'; expect(await run(seePhoto(a, 'blob:1'), 10)).toEqual({ problem: 'month' }); expect(await run(hearVoice(a, { blob: new Blob(['x']), seconds: 2, mime: 'audio/webm' } as never), 10)).toEqual({ problem: 'month' });
});
test('any other refusal is not waited for', async () => { server().code = 'SETUP'; expect(await run(seePhoto(a, 'blob:1'), 10)).toEqual({ problem: 'unavailable' }); });
