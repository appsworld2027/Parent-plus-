// What the comparison works out: the piece, the runs, the marks, the numbers, the table (ORDER section 4).
import { describe, expect, it, vi } from 'vitest';
import { clock, pieceOf, secondsOf, secondsIn } from '../../../listener/compare/piece';
import { enginesOf, whyNot } from '../../../listener/compare/engines';
import type { Recorder } from '../../../listener/core/types';
import { runCloud, runPhone, type Outcome } from '../../../listener/compare/run';
import { currentWord, doubts, shown, warm } from '../../../listener/compare/marks';
import { change, csv, keep, load, measured, open, openBook, winner, rowsOfAll, type Book } from '../../../listener/compare/book';
import { SOUND_OF_GATE } from './gate-stand-in';
import { can, fakeHearing, heard, INFO } from './support';
import { fakeRecorder, signedIn } from '../gate/support';

describe('the piece', () => {
  it('up to three minutes, inside the hour', () => {
    expect(pieceOf(600, 180, 3600)).toEqual({ from: 600, to: 780 }); expect(pieceOf(3590, 180, 3600)).toEqual({ from: 3420, to: 3600 }); expect(pieceOf(-5, 30, 3600)).toEqual({ from: 0, to: 30 });
    expect(pieceOf(0, 900, 3600)).toEqual({ from: 0, to: 180 }); expect(pieceOf(0, 180, 41.5)).toEqual({ from: 0, to: 41.5 }); expect(pieceOf(5, 30, 0)).toBeNull();
  });
  it('the time as people write it', () => { expect(clock(0)).toBe('0:00'); expect(clock(754.9)).toBe('12:34'); expect(clock(3725)).toBe('1:02:05'); for (const [t, s] of [['12:34', 754], ['1:02:05', 3725], [' 7 ', 420], ['0:75', null], ['x', null], ['', null]] as const) expect(secondsOf(t)).toBe(s); });
  it('the length of the class is where its last piece ends', () => { expect(secondsIn([{ file: 'a', from: 0, to: 5, silenced: false }, { file: 'b', from: 5, to: 8.2, silenced: true }])).toBe(8.2); expect(secondsIn([])).toBe(0); });
});

describe('the engines', () => {
  it('all are listed, those that cannot run with the reason', async () => {
    const { hearing } = fakeHearing({}, [can('shruti'), can('indic', { ready: false, why: 'This phone has too little memory.' })]), w = await signedIn({ env: { GROQ_API_KEY: 'k', GROQ_ZDR_CONFIRMED: 'yes' } }), e = await enginesOf(hearing, w.gate);
    expect(e.list.map(x => [x.id, x.ready])).toEqual([['shruti', true], ['android', false], ['indic', false], ['cloudflare-whisper', false], ['groq-whisper', true], ['sarvam-saaras', false]]); for (const x of e.list) if (!x.ready) expect(x.why).toMatch(/\w{4}/); expect(e.signIn).toBe(false);
  });
  it('the phone part fails: the cloud is still there; no connection: the phone is still there', async () => {
    const w = await signedIn(), bad = { abilities: async () => { throw new Error('native'); } } as never, a = await enginesOf(bad, w.gate); expect(a.list.filter(x => x.ready).map(x => x.id)).toEqual(['cloudflare-whisper', 'groq-whisper', 'sarvam-saaras']);
    w.answer.with = () => { throw new Error('net'); }; const b = await enginesOf(fakeHearing({ shruti: 'a' }).hearing, w.gate); expect(b.list.filter(x => x.ready).map(x => x.id)).toEqual(['shruti']); expect(b.signIn).toBe(false); expect(b.list.at(-1)!.why).toMatch(/No connection/);
  });
  it('nobody signed in: only an admin compares', async () => { const w = await signedIn(); await w.gate.signOut(); expect((await enginesOf(fakeHearing({}).hearing, w.gate)).signIn).toBe(true); });
});

describe('what can take this piece', () => {
  const S = { from: 0, to: 60 };
  it('one that is not ready says why; Saaras takes 30 seconds; nothing left today; one that would send sound by itself is not used', () => {
    expect(whyNot(can('shruti'), S, null)).toBeNull(); expect(whyNot(can('indic', { ready: false, why: 'Too little memory.' }), S, null)).toBe('Too little memory.'); expect(whyNot(can('indic', { ready: false }), S, null)).toMatch(/cannot run/);
    expect(whyNot(can('sarvam-saaras', { stays: 'leaves' }), S, null)).toMatch(/30 seconds/); expect(whyNot(can('sarvam-saaras', { stays: 'leaves' }), { from: 10, to: 40 }, null)).toBeNull();
    expect(whyNot(can('groq-whisper', { stays: 'leaves' }), S, { groq: 0 })).toMatch(/used up/); expect(whyNot(can('groq-whisper', { stays: 'leaves' }), S, { groq: 1, cloudflare: 0 })).toBeNull();
    expect(whyNot(can('android', { stays: 'leaves' }), S, null)).toMatch(/leave the phone/);
  });
  it('not known if the sound stays is a no, not a yes, also before a piece is chosen; the cloud behind its own tap is as it was', () => {
    for (const at of [S, null]) { expect(whyNot(can('android', { stays: 'unknown' }), at, null)).toMatch(/not known/i); expect(whyNot(can('android', { stays: 'leaves' }), at, null)).toMatch(/leave the phone/); expect(whyNot(can('shruti'), at, null)).toBeNull(); expect(whyNot(can('groq-whisper', { stays: 'leaves' }), at, null)).toBeNull(); }
    expect(whyNot(can('android', { stays: undefined as never }), S, null)).toMatch(/not known/i);
  });
});

describe('the runs', () => {
  const base = { classId: 'k1', from: 60, to: 120, names: INFO.children, language: INFO.language };
  it('one after the other on the same piece; one that fails never stops the others', async () => {
    const h = fakeHearing({ shruti: new Error('x'), android: 'mira was brave', indic: 'मीरा' }), out: Outcome[] = []; await runPhone({ ...base, hearing: h.hearing, engines: ['shruti', 'android', 'indic'], on: o => out.push(o) });
    expect(out.map(o => [o.engine, o.ok])).toEqual([['shruti', false], ['android', true], ['indic', true]]); expect(h.ran.every(r => r.from === 60 && r.to === 120)).toBe(true); expect(h.ran[0].names).toEqual(INFO.children);
  });
  it('no words and stretches it did not hear is a failure with the reason; no words of a quiet piece is not', async () => {
    const h = fakeHearing({ shruti: '', android: '', indic: 'mira' }), real = h.hearing.run, out: Outcome[] = []; h.hearing.run = async (...a) => ({ ...await real(...a), gaps: a[1] === 'android' ? [] : [{ from: 60, to: 120, why: 'The engine stopped.' }] });
    await runPhone({ ...base, hearing: h.hearing, engines: ['shruti', 'android', 'indic'], on: o => out.push(o) }); expect(out[0]).toEqual({ engine: 'shruti', ok: false, why: 'The engine stopped.' }); expect(out.slice(1).map(o => o.ok)).toEqual([true, true]);
  });
  it('one that never answers is ended after its time, and the next one runs', async () => {
    vi.useFakeTimers(); try { const h = fakeHearing({ shruti: 'hang', indic: 'ok' }), out: Outcome[] = [], p = runPhone({ ...base, hearing: h.hearing, engines: ['shruti', 'indic'], on: o => out.push(o) }); await vi.advanceTimersByTimeAsync(20 * 60_000); await p; expect(h.cancel).toHaveBeenCalledOnce(); expect(out.map(o => o.ok)).toEqual([false, true]); expect(!out[0].ok && out[0].why).toMatch(/too long/); } finally { vi.useRealTimers(); }
  });
  it('stop ends the one that runs and starts no other', async () => { const h = fakeHearing({ shruti: 'hang', indic: 'ok' }), stop = new AbortController(), out: Outcome[] = [], p = runPhone({ ...base, hearing: h.hearing, engines: ['shruti', 'indic'], on: o => out.push(o), signal: stop.signal }); await Promise.resolve(); stop.abort(); await p; expect(h.ran).toHaveLength(1); expect(out.map(o => o.ok)).toEqual([false]); expect(h.cancel).toHaveBeenCalled(); });
  it('the cloud: all at once with the one press; one service that fails or throws leaves the others alone', async () => {
    const out: Outcome[] = [], gate = SOUND_OF_GATE({ 'groq-whisper': heard('groq-whisper', 'mira', 60, { stays: 'leaves' }), 'cloudflare-whisper': { ok: false, code: 'FULL' }, 'sarvam-saaras': new Error('x') });
    await runCloud({ gate, tap: { classId: 'k1', from: 60, to: 80, engines: ['cloudflare-whisper', 'groq-whisper', 'sarvam-saaras'] }, language: 'auto', on: o => out.push(o) });
    expect(Object.fromEntries(out.map(o => [o.engine, o.ok]))).toEqual({ 'cloudflare-whisper': false, 'groq-whisper': true, 'sarvam-saaras': false }); expect(out.filter(o => !o.ok).every(o => !o.ok && o.why.length > 10)).toBe(true);
  });
});

describe('the marks', () => {
  it('a word is doubtful when its engine was not sure, or when more than half of the others heard it differently', () => {
    const a = heard('shruti', 'mira was brave today', 0, {}, [3]), b = heard('android', 'mira was grey today'), c = heard('groq-whisper', 'mira was brave today');
    const d = doubts([a, b, c]); expect(d.get('shruti')).toEqual([false, false, false, true]); expect(d.get('android')).toEqual([false, false, true, false]); expect(d.get('groq-whisper')).toEqual([false, false, false, false]);
  });
  it('a word close to a listed name, but not that name, is doubtful; the name itself is not', () => { const t = heard('shruti', 'mira kabeer was mera friend'), near = doubts([t], ['Mira', 'Kabir']).get('shruti')!; expect(near[0]).toBe(false); expect(near[2]).toBe(false); expect(near.some(Boolean)).toBe(true); });
  it('two engines that heard something else altogether: no word is sure', () => { const d = doubts([heard('shruti', 'one two three four'), heard('android', 'red green blue white')]); expect(d.get('shruti')).toEqual([true, true, true, true]); });
  it('worked out in small steps beforehand, it comes out the same', async () => { const all = [heard('shruti', 'mira was brave'), heard('android', 'mira was grey'), heard('groq-whisper', 'mira is brave')]; await warm(all, INFO.children); expect(doubts(all, INFO.children)).toEqual(doubts(structuredClone(all), INFO.children)); });
  it('one engine alone: its own doubts, nothing invented', () => { expect(doubts([heard('groq-whisper', 'a b')]).get('groq-whisper')).toEqual([false, false]); });
  it('differences stand on the right words, also with stops, two words in one and other letters', () => {
    const t = heard('shruti', 'Mira, – was brave'); t.utterances[0].words.push({ text: 'to day', from: 9, to: 10, score: null, doubtful: false }); const s = shown(t, [false, false, true, false, false], 'मीरा was grey to day');
    expect(s.map(w => [w.text, w.different])).toEqual([['Mira,', false], ['–', false], ['was', false], ['brave', true], ['to day', false]]); expect(s[2].doubtful).toBe(true); expect(shown(t, [], null).every(w => !w.different)).toBe(true);
  });
  it('the word that sounds now', () => { const s = shown(heard('shruti', 'a b c', 10), [], null); expect([9, 10.1, 10.9, 11.2, 12.5, 14].map(at => currentWord(s, at))).toEqual([-1, 0, 0, 1, 2, -1]); });
});

describe('the numbers', () => {
  const t = heard('shruti', 'mira was grey');
  it('wrong words and names right', () => { expect(measured('Mira was brave Kabir', t, INFO.children)).toEqual({ wrongPercent: 50, namesRight: 1, namesSaid: 2 }); });
  it('nothing typed: not known, never 0', () => { for (const truth of ['', '  ', '–']) expect(measured(truth, t, INFO.children)).toEqual({ wrongPercent: null, namesRight: null, namesSaid: null }); });
  it('no name was said, or the class has none: no number for names', () => { expect(measured('was brave', t, INFO.children)).toMatchObject({ namesRight: null, namesSaid: null }); expect(measured('Mira was grey', t, [])).toEqual({ wrongPercent: 0, namesRight: null, namesSaid: null }); });
  it('an engine that failed has none', () => { expect(measured('Mira', null, INFO.children)).toEqual({ wrongPercent: null, namesRight: null, namesSaid: null }); });
});

describe('the table on the phone', () => {
  const LIST = [can('shruti'), can('groq-whisper', { stays: 'leaves' })];
  const fill = (): Book => { let b = openBook(); b = keep(b, INFO, { from: 0, to: 60 }, [{ engine: 'shruti', ok: true, transcript: heard('shruti', 'mira was brave', 0, {}, [1]) }, { engine: 'groq-whisper', ok: false, why: 'The service is full just now.' }], '', LIST); return b; };
  it('one row for each engine and piece; a second run takes the place of the first; what was typed counts for all', () => {
    let b = fill(); expect(b.pieces).toHaveLength(1); expect(b.pieces[0].results.map(r => r.row)).toEqual([{ classId: 'k1', from: 0, to: 60, engine: 'shruti', ok: true, why: null, stays: 'phone', cost: 'free', ms: 1200, doubtful: 1, wrongPercent: null, namesRight: null, namesSaid: null, winner: false }, { classId: 'k1', from: 0, to: 60, engine: 'groq-whisper', ok: false, why: 'The service is full just now.', stays: 'leaves', cost: 'free', ms: null, doubtful: null, wrongPercent: null, namesRight: null, namesSaid: null, winner: false }]);
    b = keep(b, INFO, { from: 0, to: 60 }, [{ engine: 'shruti', ok: true, transcript: heard('shruti', 'mira was grey') }], 'Mira was brave', LIST); expect(b.pieces[0].results).toHaveLength(2); expect(b.pieces[0].results[0].row).toMatchObject({ wrongPercent: 33, namesRight: 1, namesSaid: 1 }); expect(b.pieces[0].results[1].row.wrongPercent).toBeNull();
    expect(keep(b, INFO, { from: 60, to: 120 }, [], '', LIST).pieces).toHaveLength(2);
  });
  it('a later run that fails leaves the earlier words, numbers and winner, and only says that it failed; a good one clears that', () => {
    const at = { from: 0, to: 60 }, good = winner(keep(fill(), INFO, at, [], 'Mira was brave', LIST), at, 'shruti'), before = good.pieces[0].results[0], b = keep(good, INFO, at, [{ engine: 'shruti', ok: false, why: 'No connection.' }], 'Mira was brave', LIST), now = b.pieces[0].results[0];
    expect(now.row).toEqual(before.row); expect(now.row.winner).toBe(true); expect(now.transcript).toBe(before.transcript); expect(now.failed).toBe('No connection.');
    const c = keep(b, INFO, at, [{ engine: 'shruti', ok: true, transcript: heard('shruti', 'mira was brave') }], 'Mira was brave', LIST).pieces[0].results[0]; expect(c.failed).toBeUndefined(); expect(c.row.winner).toBe(true);
    const f = keep(good, INFO, at, [{ engine: 'groq-whisper', ok: false, why: 'No connection.' }], '', LIST).pieces[0].results[1]; expect(f.row).toMatchObject({ ok: false, why: 'No connection.' }); expect(f.failed).toBeUndefined();
  });
  it('a later run that left more of the piece unheard takes nothing away and says so; one that heard as much or more takes its place', () => {
    const at = { from: 0, to: 60 }, gap = (from: number, to: number) => [{ from, to, why: 'The engine stopped.' }], run = (b: Book, text: string, gaps: { from: number; to: number; why: string }[]) => keep(b, INFO, at, [{ engine: 'shruti', ok: true, transcript: heard('shruti', text, 0, { gaps }) }], 'Mira was brave', LIST);
    const good = winner(run(openBook(), 'mira was brave', gap(50, 60)), at, 'shruti'), before = good.pieces[0].results[0], less = run(good, 'mira', gap(20, 60)).pieces[0].results[0];
    expect(less.row).toEqual(before.row); expect(less.row.winner).toBe(true); expect(less.transcript).toBe(before.transcript); expect(less.failed).toContain('40 seconds'); expect(less.failed).toContain('The engine stopped.');
    for (const gaps of [gap(0, 10), []]) { const now = run(good, 'mira was grey', gaps).pieces[0].results[0]; expect(now.transcript!.utterances[0].words[2].text).toBe('grey'); expect(now.failed).toBeUndefined(); }
  });
  it('the winner is a winner for its words: other words after a later run are none until picked again', () => {
    const at = { from: 0, to: 60 }, b = winner(fill(), at, 'shruti'), run = (text: string) => keep(b, INFO, at, [{ engine: 'shruti', ok: true, transcript: heard('shruti', text) }], '', LIST).pieces[0].results[0].row.winner; expect(run('mira was grey')).toBe(false); expect(run('mira was brave')).toBe(true);
  });
  it('one winner a piece, never one that failed; pressed again it is none', () => {
    let b = winner(fill(), { from: 0, to: 60 }, 'shruti'); expect(b.pieces[0].results.map(r => r.row.winner)).toEqual([true, false]); expect(winner(b, { from: 0, to: 60 }, 'groq-whisper')).toEqual(b); b = winner(b, { from: 0, to: 60 }, 'shruti'); expect(b.pieces[0].results.some(r => r.row.winner)).toBe(false);
  });
  it('is kept in the folder of the class and read again; rows of all classes stand together; a spoilt file stops nothing', async () => {
    const r = fakeRecorder(), b = fill(); await r.recorder.write('k1', 'compare.json', JSON.stringify(b)); expect(await load(r.recorder, 'k1')).toEqual(b); r.recorder.classes = async () => ['k1', 'k2', 'k3']; r.files.set('k2/compare.json', '{no'); expect(await rowsOfAll(r.recorder)).toHaveLength(2); expect(await load(r.recorder, 'k3')).toEqual(openBook());
  });
  it('changes come one after the other, none is lost, and all are in the file', async () => {
    const r = fakeRecorder(); r.files.set('k1/class.json', '{}'); const one = (engine: 'shruti' | 'android') => change(r.recorder, 'k1', async b => { await Promise.resolve(); return keep(b, INFO, { from: 0, to: 60 }, [{ engine, ok: true, transcript: heard(engine, 'mira') }], '', LIST); });
    const [, last] = await Promise.all([one('shruti'), one('android')]); expect(last.kept).toBe(true); expect(last.book.pieces[0].results.map(x => x.row.engine)).toEqual(['shruti', 'android']); expect(await load(r.recorder, 'k1')).toEqual(last.book); expect(await open(r.recorder, 'k1')).toBe(last.book);
  });
  it('a file that cannot be read just now is not written over', async () => { const r = fakeRecorder(); r.files.set('k1/class.json', '{}'); r.files.set('k1/compare.json', JSON.stringify(fill())); const read = r.recorder.read; r.recorder.read = async () => { throw new Error('busy'); }; await expect(change(r.recorder, 'k1', b => b)).rejects.toThrow(); r.recorder.read = read; expect((await load(r.recorder, 'k1')).pieces).toHaveLength(1); });
  it('a phone without room: the result stays on the screen and it is said that it is not kept', async () => { const r = fakeRecorder(); r.files.set('k1/class.json', '{}'); r.recorder.write = async () => { throw new Error('full'); }; const a = await change(r.recorder, 'k1', () => fill()); expect(a.kept).toBe(false); expect(a.book.pieces).toHaveLength(1); });
  it('a class that was deleted meanwhile does not come back', async () => {
    const r = fakeRecorder(), gone: string[] = []; (r.recorder as Recorder).remove = async id => { gone.push(id); for (const k of [...r.files.keys()]) if (k.startsWith(`${id}/`)) r.files.delete(k); };
    expect((await change(r.recorder, 'k1', () => fill())).kept).toBe(false); expect(r.files.size).toBe(0);
    r.files.set('k1/class.json', '{}'); const write = r.recorder.write; r.recorder.write = async (...a) => { r.files.delete('k1/class.json'); await write(...a); }; await change(r.recorder, 'k1', () => fill()); expect(r.files.size).toBe(0); expect(gone).toEqual(['k1']);
  });
  it('the export: numbers without sound, words or names; what is not known is empty and not 0', () => {
    const b = keep(fill(), INFO, { from: 0, to: 60 }, [{ engine: 'shruti', ok: true, transcript: heard('shruti', 'mira was grey') }], 'Mira was brave', LIST), text = csv(b.pieces.flatMap(p => p.results.map(r => r.row))), lines = text.trim().split('\r\n'); expect(lines).toHaveLength(3); expect(lines[1]).toContain('"33"'); expect(lines[2]).toMatch(/"The service is full just now\.".*"",""/);
    for (const w of ['mira', 'kabir', 'grey', 'brave', 'little stars', '.wav', '.aac']) expect(text.toLowerCase()).not.toContain(w);
  });
});
