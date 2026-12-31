// What the screens do with the files of a class: words are never lost, a running class is never deleted. Invented words only.
import { describe, expect, it } from 'vitest';
import type { Transcript, Utterance } from '../../../listener/core/types.ts';
import { deskOf, newId } from '../../../listener/screens/desk.ts';
import { ability, ID, info, kept, phone, pieces, summary, transcript } from './standin.ts';

const WORDS = `${ID}/words-shruti.jsonl`, nobody = { phone: '', system: '', app: '' }, gap = (from: number, to: number) => ({ from, to, why: 'The engine broke off.' });
/** One stretch of speech: a word a second. */
const says = (id: string, from: number, ...words: string[]): Utterance => ({ id, from, to: from + words.length, voice: null, words: words.map((x, i) => ({ text: x, from: from + i, to: from + i + 0.9, score: 0.9, doubtful: false })) });
const heardAs = (utterances: Utterance[], more: Partial<Transcript> = {}): Transcript => transcript(0, { to: 3600, ...more, utterances });
/** A phone with these words in the class folder, written in the engine's own way of spacing. */
function paper(old: Transcript | null, more: Record<string, string> = {}) {
  const lines = old?.utterances.map(u => JSON.stringify(u).replace('{"id":', '{ "id": ')) ?? [], p = phone({ files: kept({ ...(old ? { 'words-shruti.jsonl': lines.map(l => `${l}\n`).join('') } : {}), ...more }), transcript: old, pieces: pieces(3600) });
  let next = heardAs([]); p.hearing.run = async () => next; const desk = deskOf(p, nobody); return { p, desk, lines, again: (t: Transcript) => { next = t; return desk.hearAgain(info(), 3600); }, file: () => (p.files.get(WORDS) ?? '').split('\n').filter(Boolean), words: async () => (await desk.open(ID)).transcript!.utterances.map(u => u.words.map(x => x.text).join(' ')) };
}

describe('hearing a class again only fills, it never replaces', () => {
  it('a new hearing that reaches the end but fails in the middle takes nothing away there', async () => {
    const old = heardAs([says('u0', 10, 'one', 'two'), says('u1', 390, 'good', 'words'), says('u2', 2990, 'three')], { gaps: [gap(3000, 3600)] }), x = paper(old);
    const { added } = await x.again(heardAs([says('u0', 10, 'one', 'two'), says('u1', 2990, 'three'), says('u2', 3300, 'the', 'end')], { gaps: [gap(390, 420)] }));
    expect(added).toBe(2); expect(await x.words()).toEqual(['one two', 'good words', 'three', 'the end']); for (const l of x.lines) expect(x.file()).toContain(l);
    const now = await x.desk.open(ID); expect(now.transcript!.gaps).toEqual([]); expect(now.unheard).toBe(0);
  });
  it('one new word in the place of thirty changes nothing', async () => {
    const thirty = says('u0', 100, ...Array.from({ length: 30 }, (_, i) => `w${i}`)), x = paper(heardAs([thirty], { gaps: [gap(1800, 3600)] })); await x.again(heardAs([says('u0', 110, 'hm'), says('u1', 2000, 'later')]));
    expect(await x.words()).toEqual([thirty.words.map(w => w.text).join(' '), 'later']); expect(x.file()[0]).toBe(x.lines[0]);
  });
  it('of a stretch that lies over old words only the free words are added, on both sides', async () => {
    const x = paper(heardAs([says('u0', 12, 'c', 'd')])), { added } = await x.again(heardAs([says('u0', 10, 'a', 'b', 'C', 'D', 'e')])); expect(added).toBe(3); expect(await x.words()).toEqual(['a b', 'c d', 'e']); const ids = (await x.desk.open(ID)).transcript!.utterances.map(u => u.id); expect(new Set(ids).size).toBe(3); expect(ids[1]).toBe('u0');
  });
  it('words without times of their own are not cut: the whole stretch is left out', async () => { const u = says('u0', 10, 'a', 'b', 'c', 'd'); for (const w of u.words) { w.from = 10; w.to = 14; } const x = paper(heardAs([says('u0', 13, 'old')])); expect((await x.again(heardAs([u]))).added).toBe(0); expect(await x.words()).toEqual(['old']); });
  it('hearing again twice adds nothing twice', async () => {
    const x = paper(heardAs([says('u0', 12, 'c')])), next = heardAs([says('u0', 10, 'a', 'b', 'C', 'd'), says('u1', 50, 'e')]); await x.again(next); const once = x.file(); expect((await x.again(next)).added).toBe(0); expect(x.file()).toEqual(once);
  });
  it('interrupted halfway loses nothing: the engine breaks off, or the phone cannot write', async () => {
    const x = paper(heardAs([says('u0', 10, 'one')], { gaps: [gap(1000, 3600)] })), next = heardAs([says('u0', 2000, 'two')], { gaps: [gap(0, 1900), gap(2100, 3600)] }), run = x.p.hearing.run, write = x.p.recorder.write;
    x.p.hearing.run = async () => { throw new Error('Stopped'); }; await expect(x.again(next)).rejects.toThrow(); expect(x.file()).toEqual(x.lines); x.p.hearing.run = run;
    x.p.recorder.write = async () => { throw new Error('full'); }; await expect(x.again(next)).rejects.toThrow(); expect(x.file()).toEqual(x.lines);
    x.p.recorder.write = async (id, name, text) => { if (name.startsWith('again')) throw new Error('full'); return write(id, name, text); }; await expect(x.again(next)).rejects.toThrow(); expect(await x.words()).toEqual(['one', 'two']);
    x.p.recorder.write = write; expect((await x.again(next)).added).toBe(0); expect(await x.words()).toEqual(['one', 'two']); const now = await x.desk.open(ID); expect(now.transcript!.gaps.map(g => [g.from, g.to])).toEqual([[1000, 1900], [2100, 3600]]); expect(now.unheard).toBe(2400);
  });
  it('writes nothing when the old words cannot be read', async () => { const x = paper(heardAs([says('u0', 1, 'one')])); x.p.hearing.transcript = async () => { throw new Error('no'); }; await expect(x.again(heardAs([says('u0', 50, 'two')]))).rejects.toThrow(); expect(x.file()).toEqual(x.lines); });
  it('keeps the reason when there were no words before and there are none now', async () => { const x = paper(null); expect((await x.again(heardAs([], { gaps: [gap(0, 3600)] }))).added).toBe(0); expect((await x.desk.open(ID)).transcript!.gaps).toEqual([gap(0, 3600)]); });
  it('counts as not heard only what was recorded: not the stretch of a call', async () => { const x = paper(heardAs([says('u0', 1, 'one')], { gaps: [gap(100, 110)] })); expect((await x.desk.open(ID)).unheard).toBe(10); x.p.recorder.pieces = async () => pieces(3600, [20, 21]); expect((await x.desk.open(ID)).unheard).toBe(0); });
  it('every old utterance is still there, unchanged, after any new result (300 made by chance)', async () => {
    let seed = 7; const r = (n: number) => { seed = (seed * 1103515245 + 12345) % 2147483648; return Math.floor((seed / 2147483648) * n); };
    const some = () => { const all: Utterance[] = []; for (let at = r(9), i = 0; at < 90; i++) { const n = 1 + r(6); all.push(says(`u${i}`, at + r(10) / 10, ...Array.from({ length: n }, () => `w${r(99)}`))); at += n + 1 + r(12); } return heardAs(all.filter(() => r(4) > 0), { to: 100 + r(3500), gaps: r(2) ? [gap(r(50), 50 + r(50))] : [] }); };
    for (let k = 0; k < 300; k++) {
      const old = some(), x = paper(old), next = some(); await x.again(next); const file = x.file(), all = file.map(l => JSON.parse(l) as Utterance), fresh = all.filter(u => !old.utterances.some(o => o.id === u.id));
      expect(file.filter(l => x.lines.includes(l)), `case ${k}`).toEqual(x.lines); expect(all.map(u => u.from)).toEqual([...all.map(u => u.from)].sort((a, b) => a - b)); expect(new Set(all.map(u => u.id)).size).toBe(all.length);
      for (const u of fresh) for (const o of old.utterances) expect(u.from < o.to && u.to > o.from, `case ${k}: ${u.id} over ${o.id}`).toBe(false);
      const free = next.utterances.flatMap(u => u.words).filter(w => !old.utterances.some(o => w.from < o.to && w.to > o.from)); expect(fresh.flatMap(u => u.words)).toEqual(free); expect((await x.again(next)).added).toBe(0); expect(x.file()).toEqual(file);
    }
  });
  it('knows which summaries were made before the new words, until they are written again', async () => {
    const x = paper(heardAs([says('u0', 1, 'one')]), { 'summary-shruti-rules.json': JSON.stringify(summary()) }); await x.again(heardAs([])); expect((await x.desk.open(ID)).older).toEqual([]); await x.again(heardAs([says('u0', 50, 'two')])); const now = await x.desk.open(ID); expect(now.older).toEqual(['rules']);
    await x.desk.summary(info(), now.transcript!, 'rules'); expect((await x.desk.open(ID)).older).toEqual([]);
  });
  it('a summary that was being written while words were added is one from before them', async () => {
    const x = paper(heardAs([says('u0', 1, 'one')])); let ready = () => {}; x.p.summarise = () => new Promise(done => { ready = () => done(summary()); }); const slow = deskOf(x.p, nobody), work = slow.summary(info(), (await slow.open(ID)).transcript!, 'rules');
    x.p.hearing.run = async () => heardAs([says('u0', 50, 'two')]); await slow.hearAgain(info(), 3600); ready(); await work; expect((await slow.open(ID)).older).toEqual(['rules']);
  });
});

describe('hearing again and the engine of the class', () => {
  it('waits for the engine that still hears the class, then reads the words: what it wrote last is neither lost nor added twice', async () => {
    const x = paper(heardAs([says('u0', 1, 'one')])); await x.desk.begin(info()); await x.desk.stop(ID); let done = () => {}; const order: string[] = [], run = x.p.hearing.run;
    x.p.hearing.stopLive = () => { order.push('stopLive'); return new Promise<void>(ok => { done = () => { x.p.files.set(WORDS, `${x.p.files.get(WORDS)!}${JSON.stringify(says('u1', 50, 'last'))}\n`); ok(); }; }); }; x.p.hearing.run = async (...a) => { order.push('run'); return run(...a); };
    const work = x.again(heardAs([says('u0', 1, 'one'), says('u1', 50, 'last'), says('u2', 90, 'new')])); await new Promise(r => setTimeout(r, 5)); expect(order).toEqual(['stopLive']); done();
    expect(await work).toEqual({ added: 1, why: null }); expect(order).toEqual(['stopLive', 'run']); expect(await x.words()).toEqual(['one', 'last', 'new']);
  });
  it.each([['unknown', 'This phone’s recogniser may use the internet.'], ['unknown', null], ['leaves', null]] as const)('an engine whose sound does not surely stay on the phone hears nothing and says why: %s, %s', async (stays, why) => {
    const x = paper(heardAs([says('u0', 1, 'one')])); let ran = 0; x.p.hearing.run = async () => { ran++; return heardAs([says('u0', 50, 'two')]); }; x.p.hearing.abilities = async () => [ability('shruti', { stays, why })];
    const said = await x.desk.hearAgain(info(), 3600); expect(said.added).toBe(0); expect(said.why).toBe(why ?? said.why); expect(said.why).toMatch(/\S{3}/); expect(ran).toBe(0); expect(x.file()).toEqual(x.lines); expect(x.p.called('stopLive')).toHaveLength(0); expect(x.p.called('write')).toHaveLength(0);
  });
  it('hears nothing when the phone does not say what the engine does, or does not know it', async () => {
    for (const abilities of [async () => { throw new Error('no'); }, async () => [ability('android')]]) { const x = paper(heardAs([says('u0', 1, 'one')])); let ran = 0; x.p.hearing.run = async () => { ran++; return heardAs([]); }; x.p.hearing.abilities = abilities; expect((await x.desk.hearAgain(info(), 3600)).why).toBeTruthy(); expect(ran).toBe(0); }
  });
  it('does not begin when the coach has left while it waited', async () => {
    const x = paper(heardAs([says('u0', 1, 'one')])); let ran = 0, here = true; x.p.hearing.run = async () => { ran++; return heardAs([]); }; x.p.hearing.stopLive = async () => { here = false; }; expect(await x.desk.hearAgain(info(), 3600, () => here)).toEqual({ added: 0, why: null }); expect(ran).toBe(0); expect(x.file()).toEqual(x.lines);
  });
  it('leaves the engine of a class that is recorded now alone, also after a new start of the app', async () => { const x = paper(heardAs([says('u0', 1, 'one')])); x.p.say({ state: 'recording', classId: 'c-other' }); await x.again(heardAs([])); expect(x.p.called('stopLive')).toHaveLength(0); });
  it('a stop between the mark and the words never leaves an old summary looking new', async () => {
    const next = heardAs([says('u0', 50, 'two')]);
    // Stopped after 0, 1, 2 writes: whenever the new words are there, the summary is known as older; until then what is unheard stays so.
    for (const n of [0, 1, 2]) {
      const x = paper(heardAs([says('u0', 1, 'one')], { gaps: [gap(40, 60)] }), { 'summary-shruti-rules.json': JSON.stringify(summary()) }), write = x.p.recorder.write; let left = n; x.p.recorder.write = async (...a) => { if (left-- <= 0) throw new Error('stopped'); return write(...a); };
      await expect(x.again(next)).rejects.toThrow(); const now = await deskOf(x.p, nobody).open(ID); expect(await x.words(), `${n} writes`).toEqual(n === 2 ? ['one', 'two'] : ['one']); expect(now.older, `${n} writes`).toEqual(n ? ['rules'] : []); expect(now.transcript!.gaps).toEqual([gap(40, 60)]); expect(now.transcript!.runsAs).toBe('cactus 4.2.2');
      x.p.recorder.write = write; await x.again(next); const then = await x.desk.open(ID); expect(await x.words()).toEqual(['one', 'two']); expect(then.older).toEqual(['rules']); expect(then.transcript!.gaps).toEqual([]);
    }
  });
  it('the mark cannot be written: no word is added either', async () => { const x = paper(heardAs([says('u0', 1, 'one')]), { 'summary-shruti-rules.json': JSON.stringify(summary()) }), write = x.p.recorder.write; x.p.recorder.write = async (id, name, text) => { if (name.startsWith('again')) throw new Error('full'); return write(id, name, text); }; await expect(x.again(heardAs([says('u0', 50, 'two')]))).rejects.toThrow(); expect(x.file()).toEqual(x.lines); });
});

describe('writing a summary again', () => {
  const ai = 'groq-feedback' as const, file = `${ID}/summary-shruti-${ai}.json`, left = { ai, body: 'left', bytesOut: 9, bytesIn: 3, ms: 1 };
  it('what left cannot be read: nothing more is sent, and the old list stays', async () => {
    const p = phone({ files: { ...kept(), [file]: JSON.stringify(summary({ ai, sent: [left] })) } }), read = p.recorder.read; p.recorder.read = async (id, name) => { if (name.startsWith('summary-')) throw new Error('disk'); return read(id, name); };
    await expect(deskOf(p, nobody).summary(info(), transcript(), ai)).rejects.toThrow('disk'); expect(p.called('summarise')).toEqual([]); expect(JSON.parse(p.files.get(file)!).sent).toEqual([left]);
  });
  it('Delete takes the list of what left as well', async () => { const p = phone({ files: { ...kept(), [file]: JSON.stringify(summary({ ai, sent: [left] })) } }), desk = deskOf(p, nobody); expect((await desk.summary(info(), transcript(), ai)).sent).toEqual([left]); await desk.remove(ID); expect([...p.files.keys()]).toEqual([]); });
});
describe('one class after the other', () => {
  it('the late end of one class does not stop the engine of the next', async () => {
    const p = phone(), desk = deskOf(p, nobody), first = info({ id: 'c-1' }), second = info({ id: 'c-2' }); let ready = () => {}; const live = p.hearing.live; p.hearing.live = () => new Promise<void>(done => { ready = done; });
    await desk.begin(first); await desk.stop('c-1'); const end = desk.finish('c-1'); p.hearing.live = live; await desk.begin(second); ready(); await end; expect(p.called('stopLive')).toHaveLength(0); await desk.stop('c-2'); await desk.finish('c-2'); expect(p.called('stopLive')).toHaveLength(1);
  });
  it('a start that gave up although it records is a start', async () => { const p = phone(), desk = deskOf(p, nobody), start = p.recorder.start; p.recorder.start = async id => { await start(id); throw new Error('slow'); }; await desk.begin(info()); expect(p.files.has(`${ID}/class.json`)).toBe(true); expect(p.called('remove')).toHaveLength(0); expect(p.called('live')).toHaveLength(1); });
});

describe('a class that is being recorded', () => {
  it('is told as recording before the engine is ready, and stop waits for the engine to have begun', async () => {
    const p = phone(), desk = deskOf(p, nobody); let ready = () => {}; p.hearing.live = () => new Promise<void>(done => { ready = done; });
    const { hears } = await desk.begin(info()); expect((await p.recorder.status()).state).toBe('recording');
    await desk.stop(ID); const end = desk.finish(ID); await Promise.resolve(); expect(p.called('stopLive')).toHaveLength(0); ready(); await end; expect(p.called('stopLive')).toHaveLength(1); expect(await hears).toBe(true);
  });
  it('an engine that refuses keeps its reason, and the class is recorded', async () => {
    const p = phone(), desk = deskOf(p, nobody); p.hearing.live = async () => { throw new Error('It is busy'); }; const { hears } = await desk.begin(info()); expect(await hears).toEqual({ why: 'It is busy' }); expect((await p.recorder.status()).state).toBe('recording');
  });
  it.each(['recording', 'silenced'] as const)('cannot be deleted, alone or with all: %s', async state => {
    const p = phone({ files: kept(), status: { state, classId: ID } }), desk = deskOf(p, nobody);
    await expect(desk.remove(ID)).rejects.toThrow(); await expect(desk.removeAll()).rejects.toThrow(); expect(p.called('remove')).toHaveLength(0); expect(p.called('removeAll')).toHaveLength(0); expect((await desk.list())[0]).toMatchObject({ id: ID, running: true });
    p.say({ state: 'stopped' }); expect((await desk.list())[0].running).toBe(false); await desk.remove(ID); expect(p.files.size).toBe(0);
  });
  it('cannot be deleted while the recorder is only just starting', async () => {
    const p = phone(), desk = deskOf(p, nobody); let go = () => {}; p.recorder.start = () => new Promise<void>(done => { go = done; }); const begun = desk.begin(info()); await new Promise(r => setTimeout(r, 0));
    await expect(desk.remove(ID)).rejects.toThrow(); expect((await desk.list())[0].running).toBe(true); go(); await begun; expect(p.files.has(`${ID}/class.json`)).toBe(true);
  });
  it('is not deleted when the recorder does not say what it does', async () => { const p = phone({ files: kept() }), desk = deskOf(p, nobody); p.recorder.status = async () => { throw new Error('no'); }; await expect(desk.remove(ID)).rejects.toThrow(); expect(p.files.size).toBe(1); });
});
it('two starts within the same second are two classes, and the number suits a folder', () => { const a = newId(new Date('2026-12-31T10:15:00.120Z')), b = newId(new Date('2026-12-31T10:15:00.121Z')); expect(a).not.toBe(b); expect(a < b).toBe(true); expect(a).toMatch(/^[A-Za-z0-9_-]{1,64}$/); });
