// What the screens do with the files of a class: words are never lost, a running class is never deleted. Invented words only.
import { describe, expect, it } from 'vitest';
import type { Transcript } from '../../../listener/core/types.ts';
import { coversAsMuch, deskOf, newId } from '../../../listener/screens/desk.ts';
import { ID, info, kept, phone, transcript } from './standin.ts';

const WORDS = `${ID}/words-shruti.jsonl`, lines = (t: Transcript) => t.utterances.map(u => `${JSON.stringify(u)}\n`).join('');
/** A phone whose engine reads its words from the class folder, as the real one does. */
function paper(old: Transcript | null, next: Transcript) {
  const p = phone({ files: kept(old ? { 'words-shruti.jsonl': lines(old) } : {}) });
  p.hearing.transcript = async () => { const f = p.files.get(WORDS); return f === undefined ? null : { ...(old ?? transcript(0, { runsAs: '' })), utterances: f.split('\n').filter(Boolean).map(l => JSON.parse(l)) }; };
  p.hearing.run = async () => next; return { p, desk: deskOf(p, { phone: '', system: '', app: '' }) };
}
const gap = (from: number, to: number) => ({ from, to, why: 'The engine broke off.' });

describe('hearing a class again', () => {
  const old = transcript(48, { to: 3600, gaps: [gap(20, 3600)] });
  it.each([
    ['nothing but one gap', transcript(0, { to: 3600, gaps: [gap(0, 3600)] })],
    ['no word and no gap: silence is not better than words', transcript(0, { to: 3600 })],
    ['fewer words and a longer gap', transcript(24, { to: 3600, gaps: [gap(10, 3600)] })],
    ['fewer words, though it says it heard everything', transcript(12, { to: 3600 })],
  ])('keeps the words that are there when the new result has %s', async (_, next) => {
    const { p, desk } = paper(old, next), before = p.files.get(WORDS), r = await desk.hearAgain(info(), 3600);
    expect(r.kept).toBe(true); expect(r.words.utterances).toEqual(old.utterances); expect(p.files.get(WORDS)).toBe(before); expect((await desk.open(ID)).transcript!.gaps).toEqual(old.gaps);
  });
  it('takes the new words when they cover more, and keeps their gaps with them', async () => {
    const next = transcript(400, { to: 3600, gaps: [gap(1800, 1830)] }), { p, desk } = paper(old, next), r = await desk.hearAgain(info(), 3600);
    expect(r.kept).toBe(false); const now = (await desk.open(ID)).transcript!; expect(now.utterances.map(u => u.words)).toEqual(next.utterances.map(u => u.words)); expect(now.utterances).toEqual(r.words.utterances);
    const before = new Set(old.utterances.map(u => u.id)); expect(now.utterances.filter(u => before.has(u.id)), 'a summary of the old words must not point at new ones').toEqual([]); expect(new Set(now.utterances.map(u => u.id)).size).toBe(next.utterances.length); expect(now.gaps).toEqual([gap(1800, 1830)]);
  });
  it('keeps the reason when there were no words before and there are none now', async () => { const { desk } = paper(null, transcript(0, { to: 60, gaps: [gap(0, 60)] })); expect((await desk.hearAgain(info(), 60)).kept).toBe(false); expect((await desk.open(ID)).transcript!.gaps).toEqual([gap(0, 60)]); });
  it('writes nothing when the old words cannot be read', async () => { const { p, desk } = paper(old, transcript(400)); p.hearing.transcript = async () => { throw new Error('no'); }; const before = p.files.get(WORDS); await expect(desk.hearAgain(info(), 3600)).rejects.toThrow(); expect(p.files.get(WORDS)).toBe(before); });
  it('counts gaps that lie over each other once, and a stretch after the end not at all', () => {
    const a = transcript(48, { to: 100, gaps: [gap(50, 80), gap(60, 90)] }), b = transcript(48, { to: 100, gaps: [gap(50, 90), gap(100, 500)] }); expect(coversAsMuch(a, b, 100)).toBe(true); expect(coversAsMuch(b, a, 100)).toBe(true);
    expect(coversAsMuch(transcript(48, { to: 100, gaps: [gap(50, 95)] }), a, 100)).toBe(false);
  });
});

describe('a class that is being recorded', () => {
  it('is told as recording before the engine is ready, and stop waits for the engine to have begun', async () => {
    const p = phone(), desk = deskOf(p, { phone: '', system: '', app: '' }); let ready = () => {}; p.hearing.live = () => new Promise<void>(done => { ready = done; });
    const { hears } = await desk.begin(info()); expect((await p.recorder.status()).state).toBe('recording');
    await desk.stop(ID); const end = desk.finish(ID); await Promise.resolve(); expect(p.called('stopLive')).toHaveLength(0); ready(); await end; expect(p.called('stopLive')).toHaveLength(1); expect(await hears).toBe(true);
  });
  it.each(['recording', 'silenced'] as const)('cannot be deleted, alone or with all: %s', async state => {
    const p = phone({ files: kept(), status: { state, classId: ID } }), desk = deskOf(p, { phone: '', system: '', app: '' });
    await expect(desk.remove(ID)).rejects.toThrow(); await expect(desk.removeAll()).rejects.toThrow(); expect(p.called('remove')).toHaveLength(0); expect(p.called('removeAll')).toHaveLength(0); expect((await desk.list())[0]).toMatchObject({ id: ID, running: true });
    p.say({ state: 'stopped' }); expect((await desk.list())[0].running).toBe(false); await desk.remove(ID); expect(p.files.size).toBe(0);
  });
  it('cannot be deleted while the recorder is only just starting', async () => {
    const p = phone(), desk = deskOf(p, { phone: '', system: '', app: '' }); let go = () => {}; p.recorder.start = () => new Promise<void>(done => { go = done; }); const begun = desk.begin(info()); await new Promise(r => setTimeout(r, 0));
    await expect(desk.remove(ID)).rejects.toThrow(); expect((await desk.list())[0].running).toBe(true); go(); await begun; expect(p.files.has(`${ID}/class.json`)).toBe(true);
  });
  it('is not deleted when the recorder does not say what it does', async () => { const p = phone({ files: kept() }), desk = deskOf(p, { phone: '', system: '', app: '' }); p.recorder.status = async () => { throw new Error('no'); }; await expect(desk.remove(ID)).rejects.toThrow(); expect(p.files.size).toBe(1); });
});
it('two starts within the same second are two classes, and the number suits a folder', () => { const a = newId(new Date('2026-12-31T10:15:00.120Z')), b = newId(new Date('2026-12-31T10:15:00.121Z')); expect(a).not.toBe(b); expect(a < b).toBe(true); expect(a).toMatch(/^[A-Za-z0-9_-]{1,64}$/); });
