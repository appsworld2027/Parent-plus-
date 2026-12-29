// V6.6-CHG-35, V6-R-79 to 81: Fill in the notes. What is asked, when nothing is asked, and what becomes of the answer. No AI service is called: a stand-in keeps the rules of src/contracts/reviewAi.ts.
import { describe, expect, it, vi } from 'vitest';
import type { MomentAnswer } from '../src/contracts/reviewAi';
import type { CheckValues, Point } from '../src/v6/record/check/types';
import { changePoint, cyclePointSkill, putNotes, stillTimes, writeNotes, type NotesAsk, type NotesIO } from '../src/v6/record/check/notes';

const answer = (more: Partial<MomentAnswer> = {}): MomentAnswer => ({ title: 'A short beam moment', story: [{ at: 6, text: 'A cone marks the middle' }, { at: 2, text: 'The low beam stands on mats.' }], points: [{ text: 'the cone gave a clear place to stop', source: 'ai_saw', at: 6, quote: '', student: 'k1', skills: [{ skill: 'Balance', value: 'up' }], safety: null }, { text: 'You gave short cues', source: 'ai_heard', at: null, quote: 'One step, then stop', student: null, skills: [], safety: null }], ideas: [{ text: 'use the cone again', point: 0 }], ...more });
const VALUES: CheckValues = { purpose: 'class', activity: null, who: ['k1'], none: false, words: '', said: '', title: '', aiWords: '', aiTitle: '', points: [], skills: [], progress: false, keep: null, agreed: false, share: null };
let n = 0; const newId = () => `p${++n}`;
const put = (v: Partial<CheckValues> = {}, a = answer(), said = 'Arms out. One step, then stop.') => { n = 0; return putNotes({ ...VALUES, said, ...v }, a, 12, newId); };
const still = { at: 1, blob: new Blob(['j'], { type: 'image/jpeg' }) }, sound = new Blob(['s'], { type: 'audio/wav' });
const ask = (more: Partial<NotesAsk> = {}): NotesAsk => ({ video: 'blob:1', sound, seconds: 12.6, academy: 'a1', who: [{ id: 'k1', agreed: true }], none: false, said: '', wrote: 'my words', subject: 'Gymnastics', theme: 'Balance', activity: null, skills: ['Balance'], children: [{ id: 'k1', names: ['Rehan'] }], others: ['Arjun'], ...more });
const io = (more: Partial<NotesIO> = {}): NotesIO => ({ stills: vi.fn(async () => [still, { ...still, at: 6 }, { ...still, at: 11 }]), words: vi.fn(async () => ({ text: 'Arms out. One step, then stop.', parts: [] })), notes: vi.fn(async () => answer()), ...more });
const run = (a: NotesAsk, i: NotesIO, stop = new AbortController()) => { const steps: number[] = []; return writeNotes(a, i, stop.signal, s => steps.push(s)).then(end => ({ end, steps })); };
const no = (code: string) => async () => { throw Object.assign(new Error('no'), { code }); };

describe('before anything is sent', () => {
  it('nobody said who can be seen: it asks, and nothing leaves the phone', async () => { const i = io(); expect((await run(ask({ who: [], none: false }), i)).end).toEqual({ problem: 'who' }); expect(i.stills).not.toHaveBeenCalled(); expect(i.words).not.toHaveBeenCalled(); expect(i.notes).not.toHaveBeenCalled(); });
  it('one visible child without the parent’s yes to AI: refused on the phone too', async () => { const i = io(); expect((await run(ask({ who: [{ id: 'k1', agreed: true }, { id: 'k2', agreed: false }] }), i)).end).toEqual({ problem: 'agree', ids: ['k2'] }); expect(i.words).not.toHaveBeenCalled(); expect(i.notes).not.toHaveBeenCalled(); });
  it('three stills: early, middle and late, on whole seconds', () => { expect(stillTimes(12)).toEqual([2, 6, 10]); expect(stillTimes(120)).toEqual([20, 60, 100]); expect(stillTimes(2)).toEqual([0, 1]); expect(stillTimes(1)).toEqual([0]); expect(stillTimes(0)).toEqual([0]); });
});
describe('what is sent', () => {
  it('stills, the words of the sound and the coach’s words, once each', async () => {
    const i = io(), { end, steps } = await run(ask(), i); expect(end).toMatchObject({ said: 'Arms out. One step, then stop.', answer: { title: 'A short beam moment' } }); expect(steps).toEqual([0, 1]);
    expect(i.words).toHaveBeenCalledWith({ academy: 'a1', sound, moment: { visible: ['k1'], none: false } }, expect.anything()); expect(i.notes).toHaveBeenCalledTimes(1);
    expect(i.notes).toHaveBeenCalledWith({ request: { academy: 'a1', at: [1, 6, 11], seconds: 12, said: 'Arms out. One step, then stop.', wrote: 'my words', subject: 'Gymnastics', theme: 'Balance', activity: null, skills: ['Balance'], children: [{ id: 'k1', names: ['Rehan'] }], others: ['Arjun'], visible: ['k1'], none: false }, pictures: [still.blob, still.blob, still.blob] }, expect.anything());
  });
  it('words the coach typed under What was said are used as they are, and the sound stays', async () => { const i = io(), { end } = await run(ask({ said: 'Arms out' }), i); expect(i.words).not.toHaveBeenCalled(); expect(end).toMatchObject({ said: null }); });
  it('no sound, no words in it, or no speech service: the pictures alone still give notes', async () => { for (const i of [io(), io({ words: no('NO_WORDS') }), io({ words: no('OFF') }), io({ words: no('BUSY') })]) expect((await run(ask(), i)).end).toHaveProperty('answer'); const i = io(); await run(ask({ sound: null }), i); expect(i.words).not.toHaveBeenCalled(); });
  it('a sound over 5 MB is not sent', async () => { const i = io(), big = { size: 6 * 1024 * 1024 } as Blob; await run(ask({ sound: big }), i); expect(i.words).not.toHaveBeenCalled(); });
});
describe('when it does not come', () => {
  it('each refusal has its own words on the screen', async () => {
    for (const [code, problem] of [['OFF', 'none'], ['SETUP', 'none'], ['LIMIT', 'busy'], ['BUSY', 'busy'], ['UNAVAILABLE', 'busy'], ['PROVIDER', 'bad'], ['NO_AGREEMENT', 'agree'], ['WHO', 'who'], ['INVALID', 'bad'], ['', 'bad']] as const) expect((await run(ask(), io({ notes: no(code) }))).end, code).toMatchObject({ problem });
    expect((await run(ask(), io({ stills: async () => { throw new Error('video'); } }))).end).toEqual({ problem: 'pic' }); expect((await run(ask(), io({ notes: async () => answer({ story: [], points: [] }) }))).end).toMatchObject({ problem: 'bad' });
  });
  it('a piece the two listeners heard differently is marked for the coach, and no notes are made from it (P399)', async () => {
    const i = io({ words: vi.fn(async () => ({ text: 'Arms out. This is the only way.', parts: [{ at: 0, text: 'Arms out.' }, { at: 4, text: 'This is the only way.', unsure: ['This', 'is', 'the', 'only', 'way'] }] })) }), got = (await run(ask(), i)).end;
    expect(got).toMatchObject({ said: 'Arms out. This is the only way. (?)' }); expect(JSON.stringify(vi.mocked(i.notes).mock.calls[0][0].request)).toContain('"said":"Arms out."');
  });
  it('the parent’s no in the words of the sound stops the pictures too', async () => { const i = io({ words: no('NO_AGREEMENT') }); expect((await run(ask(), i)).end).toMatchObject({ problem: 'agree' }); expect(i.notes).not.toHaveBeenCalled(); });
  it('what was heard is not lost when the notes fail', async () => { expect((await run(ask(), io({ notes: no('BUSY') }))).end).toEqual({ problem: 'busy', said: 'Arms out. One step, then stop.' }); });
  it('Stop: nothing more is sent and a late answer changes nothing', async () => { const stop = new AbortController(), i = io({ words: async () => { stop.abort(); return { text: 'late', parts: [] }; } }); expect((await run(ask(), i, stop)).end).toBeNull(); expect(i.notes).not.toHaveBeenCalled(); });
});
describe('what the coach gets to check', () => {
  it('what happened with its times in order, key points to keep, ideas not added', () => {
    const v = put(); expect(v.words).toBe('0:02 The low beam stands on mats.\n0:06 A cone marks the middle.'); expect(v.aiWords).toBe(v.words); expect(v.title).toBe('A short beam moment');
    expect(v.points).toEqual([{ id: 'p1', body: 'The cone gave a clear place to stop', source: 'ai_saw', at: 6, quote: '', student: 'k1', skills: [{ skill: 'Balance', value: 'up' }], on: true, edited: false, safety: null }, { id: 'p2', body: 'You gave short cues', source: 'ai_heard', at: null, quote: 'One step, then stop', student: null, skills: [], on: true, edited: false, safety: null }, { id: 'p3', body: 'Use the cone again', source: 'ai_idea', at: null, quote: 'The cone gave a clear place to stop', student: null, skills: [], on: false, edited: false, safety: null }]);
  });
  it('the coach’s own words and title stay; writing again replaces only what AI wrote', () => {
    const one = put({ words: 'Mine', title: 'My title' }); expect(one.words.startsWith('Mine\n0:02 ')).toBe(true); expect(one.title).toBe('My title'); const two = putNotes({ ...one, title: '' }, answer({ title: 'New', story: [{ at: 1, text: 'Other' }] }), 12, newId); expect(two.words).toBe('Mine\n0:01 Other.'); expect(two.title).toBe('New'); expect(putNotes({ ...two }, answer({ title: 'Newer' }), 12, newId).title).toBe('Newer');
  });
  it('checked once more on the phone: words nobody said, a child who cannot be seen, a time outside the video, scores', () => {
    const p = answer().points, bad = put({}, answer({ points: [{ ...p[1], quote: 'Never said this' }, { ...p[0], student: 'k9', at: 99 }, { ...p[0], text: 'Mastered 80% of it' }], ideas: [{ text: 'Follows from nothing', point: 0 }, { text: 'Go on', point: 1 }, { text: 'Score them', point: 1 }] }));
    expect(bad.points.map(x => [x.source, x.student, x.at])).toEqual([['ai_saw', null, 12], ['ai_idea', null, null]]); expect(bad.points[1].body).toBe('Go on');
  });
  it('with several children a point that was seen belongs to none of them; one that was heard keeps the child it names', () => { const p = answer().points; expect(put({ who: ['k1', 'k2'] }, answer({ points: [p[0], { ...p[1], student: 'k2' }] })).points.slice(0, 2).map(x => x.student)).toEqual([null, 'k2']); expect(put({ who: [], none: true }).points[0].student).toBeNull(); });
  it('a point about somebody hurt is never the reason for an idea', () => { const p = answer().points; expect(put({}, answer({ points: [{ ...p[0], safety: 'injury' }] })).points.map(x => x.source)).toEqual(['ai_saw']); });
  it('a changed point says so, an emptied one is gone; its skill: practice, then nothing', () => {
    const all = put().points as Point[]; expect(changePoint(all, 'p1', 'She stopped')[0]).toMatchObject({ body: 'She stopped', edited: true }); expect(changePoint(all, 'p1', all[0].body)[0].edited).toBe(false); expect(changePoint(all, 'p1', ' ').map(p => p.id)).toEqual(['p2', 'p3']);
    const one = cyclePointSkill(all, 'p1', 'Balance'); expect(one[0].skills).toEqual([{ skill: 'Balance', value: 'work' }]); expect(cyclePointSkill(one, 'p1', 'Balance')[0].skills).toEqual([]);
  });
});
