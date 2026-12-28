// "Prepare my review" (10-V6.6-CHANGES 4.3, 4.7, 6.4): words first, then sorting; whatever the service does, the coach gets lines or a plain answer. No service is asked here.
import { describe, expect, it, vi } from 'vitest';
import type { SortAnswer, WordsAnswer } from '../src/contracts/reviewAi';
import { prepare, type Services } from '../src/v6/review/prepare';
import type { DraftFacts } from '../src/v6/review/draft';

const facts: DraftFacts = { children: [{ id: 'rehan', name: 'Rehan Khan' }], everyone: [{ id: 'z', name: 'Zoya Sen' }], activities: [], done: [], skills: ['balance'], pack: 'gymnastics', topic: null, course: null, month: null, week: null, lesson: null };
const heard: WordsAnswer = { text: 'Rehan was brave. Good energy.', parts: [{ at: 2, text: 'Rehan was brave.' }, { at: 6, text: 'Good energy.' }] }, sound = { id: 'a', seconds: 8, sound: new Blob(['x']), fromFile: false };
const world = (o: Partial<Services> = {}) => { const s: Services = { words: vi.fn(async () => heard), sort: vi.fn(async () => { throw Object.assign(new Error(), { code: 'OFF' }); }), online: () => true, ...o }; return s; };
const run = (s: Services, o = {}) => prepare({ academy: 'a1', sounds: [sound], typed: '', way: 'said', facts, coach: 'Asha Rao', ...o }, s);

describe('prepare', () => {
  it('the service is off: the fixed rules sort, with the second of each line', async () => { const r = await run(world()); expect(r).toMatchObject({ words: heard.text }); if ('problem' in r) throw r; expect(r.lines.map(l => [l.section, l.at])).toEqual([['student', 2], ['class', 6]]); expect(r.offered).toBeNull(); });
  it.each(['LIMIT', 'BUSY', 'PROVIDER', 'SETUP', 'UNAVAILABLE', 'NO_ANSWER'])('sorting says %s: still lines', async code => { const r = await run(world({ sort: async () => { throw Object.assign(new Error(), { code }); } })); expect('lines' in r && r.lines).toHaveLength(2); });
  it('sorting that does not end is not waited for', async () => { vi.useFakeTimers(); const p = run(world({ sort: () => new Promise(() => undefined) })); await vi.advanceTimersByTimeAsync(15_100); const r = await p; vi.useRealTimers(); expect('lines' in r && r.lines).toHaveLength(2); });
  it('long notes wait no longer than short ones: 15 seconds, then the fixed rules', async () => { vi.useFakeTimers(); const typed = 'Rehan was brave. '.repeat(40).trim(); let r: unknown = null; void run(world({ sort: () => new Promise(() => undefined) }), { sounds: [], typed, way: 'wrote' }).then(x => { r = x; }); await vi.advanceTimersByTimeAsync(15_100); vi.useRealTimers(); expect(r).toMatchObject({ words: typed }); });
  it('what it answers is used, and what it left out is sorted here', async () => {
    const answer: SortAnswer = { lines: [{ id: 'l0', section: 'student', text: 'Brave today', quote: 'Rehan was brave.', from: 0, to: 16, student: 'rehan', ask: [], unknown: null, guess: false, activity: null, worked: null, skills: [], theme: null, safety: null }], ideas: [{ text: 'Try a higher beam', line: 'l0' }], rest: [{ quote: 'Good energy.', from: 17, to: 29 }] };
    const r = await run(world({ sort: async () => answer })); if ('problem' in r) throw r; expect(r.lines.map(l => l.text)).toEqual(['Brave today', 'Good energy']); expect(r.offered).toEqual([{ key: 'ai0', text: 'Try a higher beam', line: r.lines[0].id }]);
  });
  it('an empty answer is no answer', async () => { const r = await run(world({ sort: async () => ({ lines: [], ideas: [], rest: [] }) })); expect('lines' in r && r.lines).toHaveLength(2); });
  it('offline: nothing is asked, the words stay', async () => { const s = world({ online: () => false }); expect(await run(s)).toEqual({ problem: 'offline' }); expect(s.words).not.toHaveBeenCalled(); });
  it('offline and written: the rules need no connection', async () => { const r = await run(world({ online: () => false }), { sounds: [], typed: 'Good energy.', way: 'wrote' }); expect('lines' in r && r.lines).toMatchObject([{ source: 'wrote' }]); });
  it.each([['NO_WORDS', 'empty'], ['LIMIT', 'busy'], ['BUSY', 'busy'], ['OFF', 'error'], ['TOO_LONG', 'long'], ['TOO_LARGE', 'long'], ['', 'error']])('words: %s → %s', async (code, problem) => { expect(await run(world({ words: async () => { throw Object.assign(new Error(), { code }); } }))).toEqual({ problem }); });
  it('two sounds: one after the other, times go on; a silent one does not spoil the other', async () => {
    let n = 0; const s = world({ words: async () => { if (n++ === 1) throw Object.assign(new Error(), { code: 'NO_WORDS' }); return n === 1 ? heard : { text: 'We sang.', parts: [{ at: 1, text: 'We sang.' }] }; } });
    const r = await run(s, { sounds: [sound, { ...sound, id: 'b' }, { ...sound, id: 'c' }] }); if ('problem' in r) throw r; expect(r.words).toBe('Rehan was brave. Good energy. We sang.'); expect(r.lines.at(-1)).toMatchObject({ text: 'We sang', at: 17 });
  });
  it('the coach’s own name and other children go along as names to hide', async () => { const s = world(); await run(s); expect(vi.mocked(s.sort).mock.calls[0][0]).toMatchObject({ others: ['Asha Rao', 'Zoya Sen'], children: [{ id: 'rehan', names: ['Rehan Khan'] }], skills: ['balance'] }); });
});
