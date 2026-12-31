// @vitest-environment happy-dom
// The founder's comparison with the real gate, the lab's server stand-in and invented names (ORDER section 4).
import React, { act } from 'react';
import { Share } from 'react-native';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Ability, Hearing, Recorder } from '../../../../listener/core/types';
import { load } from '../../../../listener/compare/book';
import { Compare } from '../../../../listener/screens/compare/index';
import { can, fakeHearing, INFO } from '../../../class-listener/compare/support';
import { fakeRecorder, json, signedIn, type World } from '../../../class-listener/gate/support';
import { close, find, off, one, press, settle, show, text, type, until } from './screen';

afterEach(async () => { await close(); vi.restoreAllMocks(); });
type Says = Parameters<typeof fakeHearing>[0];
async function open(says: Says = { shruti: 'mira was brave', android: 'mira was grey' }, o: { abilities?: Ability[]; world?: World; r?: ReturnType<typeof fakeRecorder>; hearing?: Partial<Hearing> } = {}) {
  const w = o.world ?? await signedIn(), h = fakeHearing(says, o.abilities), r = o.r ?? fakeRecorder(); if (!r.files.has('k1/class.json')) r.files.set('k1/class.json', JSON.stringify(INFO)); Object.assign(h.hearing, o.hearing);
  await show(<Compare recorder={r.recorder} hearing={h.hearing} gate={w.gate} summarise={vi.fn()} info={INFO} />); await settle(); return { w, h, r };
}
const sounds = (w: World) => w.calls.filter(c => c.url.endsWith('/transcribe')), card = (name: string) => one('region', new RegExp(`^${name}`));
const run = async () => { await press('button', 'Compare on the phone'); await until('the runs are over', () => !find('button', 'Stop').length); };
const engine = (name: string) => one('checkbox', new RegExp(`^${name}`));
const only = async (...names: string[]) => { for (const e of find('checkbox', /./)) if (!off(e) && (e.getAttribute('aria-checked') === 'true') !== names.some(n => e.getAttribute('aria-label')!.startsWith(n))) { await act(async () => { e.click(); }); await settle(5); } };

describe('who may compare, and when', () => {
  it('nobody signed in: shut, and nothing of the comparison is shown', async () => { const w = await signedIn(); await w.gate.signOut(); await open({}, { world: w }); expect(text()).toContain('only for the Admin'); expect(find('checkbox', /./)).toHaveLength(0); expect(find('button', /^Send/)).toHaveLength(0); });
  it('while a class is recorded nothing runs and nothing is sent', async () => {
    const { r } = await open(); one('button', 'Compare on the phone'); await act(async () => { r.says({ state: 'recording', classId: 'k2' }); }); expect(text()).toContain('A class is being recorded'); expect(find('button', /^(Send|Compare on)/)).toHaveLength(0);
    await act(async () => { r.says({ state: 'stopped' }); }); one('button', 'Compare on the phone');
  });
  it('a class without sound says so', async () => { const r = fakeRecorder(); r.recorder.pieces = async () => []; await open({}, { r }); expect(text()).toContain('no sound'); expect(find('button', /^Send/)).toHaveLength(0); });
  it('what cannot be read is said, and can be tried again', async () => { const r = fakeRecorder(), pieces = r.recorder.pieces; r.recorder.pieces = async () => { throw new Error('disk'); }; await open(undefined, { r }); expect(text()).toContain('could not be read'); r.recorder.pieces = pieces; await press('button', 'Try again'); one('button', 'Compare on the phone'); });
});

describe('the piece and the engines', () => {
  it('is typed and up to three minutes; a time that is none is said and nothing can run', async () => {
    const { h, r } = await open(); await type(/^Start/, '10:00'); await press('radio', /^3 minutes/); expect(text()).toContain('From 10:00 to 13:00'); await press('button', /^Play this piece/); expect(r.played).toEqual([{ from: 600, to: 780 }]); await act(async () => { r.at(0, false); });
    await run(); expect(h.ran.map(x => [x.from, x.to])).toEqual([[600, 780], [600, 780]]);
    await type(/^Start/, 'soon'); expect(text()).toContain('12:34'); expect(off(one('button', 'Compare on the phone'))).toBe(true); expect(off(one('button', /^Send/))).toBe(true);
  });
  it('an engine that cannot run is grey with its reason; Saaras only up to 30 seconds', async () => {
    await open({}, { abilities: [can('shruti'), can('indic', { ready: false, why: 'This phone has too little memory.' }), can('android', { stays: 'leaves' })] });
    const indic = engine('IndicConformer'); expect(off(indic)).toBe(true); expect(indic.textContent).toContain('This phone has too little memory.'); expect(off(engine('Android'))).toBe(true); expect(off(engine('Shruti'))).toBe(false);
    await press('radio', /^1 minute/); expect(off(engine('Saaras'))).toBe(true); expect(engine('Saaras').textContent).toContain('30 seconds'); await press('radio', /^30 seconds/); expect(off(engine('Saaras'))).toBe(false); expect(engine('Saaras').textContent).toContain('Paid'); expect(engine('Whisper on Groq').textContent).toContain('Free');
  });
  it('an engine that does not know where the sound goes is grey with the reason and hears nothing, also while no piece is written', async () => {
    const { h } = await open({ shruti: 'mira was brave' }, { abilities: [can('shruti'), can('android', { stays: 'unknown' })] }); const grey = () => { expect(off(engine('Android'))).toBe(true); expect(engine('Android').getAttribute('aria-checked')).toBe('false'); expect(engine('Android').textContent).toMatch(/not known/i); };
    grey(); await run(); expect(h.ran.map(x => x.engine)).toEqual(['shruti']); await type(/^Start/, 'soon'); grey();
  });
  it('a model is fetched only after a tap, and the engine can then be chosen', async () => {
    const download = vi.fn(async (_e: string, on: (p: number) => void) => { on(0.5); return can('indic'); }); await open({}, { abilities: [can('shruti'), can('indic', { ready: false, needs: 'download', why: 'Its model is not here yet.' })], hearing: { download } as never });
    expect(download).not.toHaveBeenCalled(); await press('button', /^Download IndicConformer/); expect(off(engine('IndicConformer'))).toBe(false);
  });
});

describe('on the phone', () => {
  it('runs the chosen engines, puts them side by side and keeps them; one that fails leaves the others alone; no sound leaves', async () => {
    const { w, r } = await open({ shruti: new Error('x'), android: 'mira was grey', indic: 'mira was brave' }); await run();
    expect(card('Shruti').textContent).toContain('It failed on this phone.'); expect(card('Android').textContent).toContain('grey'); expect(card('Android').textContent).toContain('1.2 s'); expect(card('Android').textContent).toContain('Stays on the phone'); expect(card('IndicConformer').textContent).toContain('brave');
    expect(sounds(w)).toHaveLength(0); expect((await load(r.recorder, 'k1')).pieces[0].results).toHaveLength(3);
  });
  it('Stop ends the run, and a stopped engine leaves no result', async () => { const { h, r } = await open({ shruti: 'hang', android: 'x' }); await press('button', 'Compare on the phone'); expect(text()).toContain('Shruti is listening'); await press('button', 'Stop'); await until('it stopped', () => !find('button', 'Stop').length); expect(h.cancel).toHaveBeenCalled(); expect(h.ran).toHaveLength(1); expect((await load(r.recorder, 'k1')).pieces).toHaveLength(0); });
  it('leaving the screen ends the run', async () => { const { h } = await open({ shruti: 'hang' }); await press('button', 'Compare on the phone'); await close(); await new Promise(ok => { setTimeout(ok, 20); }); expect(h.cancel).toHaveBeenCalledOnce(); });
});

describe('through the cloud', () => {
  it('nothing leaves before the tap; one tap sends once to each named service, twice pressed as well; no file stays', async () => {
    const { w, r } = await open(); await type(/^Start/, '1:00'); await only('Whisper on Groq', 'Whisper on Cloudflare'); expect(text()).toContain('This piece leaves your phone'); expect(sounds(w)).toHaveLength(0); expect(r.read.cut).toBe(0);
    const b = one('button', /^Send/); await act(async () => { b.click(); b.click(); }); await until('both answered', () => (find('region', /^Whisper/).length === 2)); expect(sounds(w)).toHaveLength(2); expect(r.read).toEqual({ cut: 1, bytes: 1 }); expect(r.made.size).toBe(0);
    expect(card('Whisper on Groq').textContent).toContain('Leaves the phone'); expect(card('Whisper on Groq').textContent).toContain('brave');
  });
  it('a sound file that cannot be removed from the phone is said, and the answer is still there', async () => {
    const r = fakeRecorder(); r.recorder.drop = async () => { throw new Error('busy'); }; await open({}, { r }); await only('Whisper on Groq'); expect(text()).not.toContain('could not be removed'); await press('button', /^Send/);
    await until('it is said', () => /sound file of this piece could not be removed/.test(text())); await until('the answer', () => find('region', /^Whisper on Groq/).length === 1); expect(card('Whisper on Groq').textContent).toContain('brave'); expect(text()).toContain('could not be removed');
  });
  it('one service that fails is said in plain words and leaves the other alone', async () => {
    const w = await signedIn(); let n = 0; w.answer.with = c => (c.url.endsWith('/transcribe') && n++ === 0 ? json({ ok: false, code: 'FULL' }, 502) : null); await open({}, { world: w, abilities: [] }); await only('Whisper on Groq', 'Whisper on Cloudflare'); await press('button', /^Send/); await until('both answered', () => find('region', /^Whisper/).length === 2);
    expect(find('region', /^Whisper/).map(e => /full just now/.test(e.textContent!)).sort()).toEqual([false, true]);
  });
  it('a result that comes after the screen was closed is kept for the piece that was sent', async () => {
    const w = await signedIn(); let go = () => {}; const wait = new Promise<void>(ok => { go = ok; }); w.answer.with = async c => { if (c.url.endsWith('/transcribe')) await wait; return null; };
    const { r } = await open({}, { world: w }); await only('Whisper on Groq'); await press('button', /^Send/); expect(off(one('button', /^Send/))).toBe(true); await close(); go(); await until('the result is kept', () => r.files.has('k1/compare.json')); expect((await load(r.recorder, 'k1')).pieces[0]).toMatchObject({ from: 0, to: 60, results: [{ row: { engine: 'groq-whisper', ok: true } }] });
  });
});

describe('side by side', () => {
  it('marks differences and doubtful words with a sign and in words, not only a colour', async () => {
    const { h } = await open(); const real = h.hearing.run; h.hearing.run = async (...a) => { const t = await real(...a); if (a[1] === 'android') t.utterances[0].words[1].doubtful = true; return t; };
    await run(); await until('the marks', () => /≠/.test(card('Android').textContent!)); const words = one('button', /^From 0:00/, card('Android')); expect(words.getAttribute('aria-label')).toMatch(/different: .*grey/); expect(words.getAttribute('aria-label')).toMatch(/doubtful: was/); expect(card('Shruti').textContent).not.toContain('≠');
  });
  it('each transcript follows the sound, and a tap on its words plays from there', async () => {
    const { r } = await open(); await run(); await press('button', /^From 0:00/, card('Android')); expect(r.played.at(-1)).toEqual({ from: 0, to: 60 }); await act(async () => { r.at(2.2); });
    for (const n of ['Shruti', 'Android']) expect(card(n).querySelector('[aria-current="true"]')?.textContent).toMatch(/brave|grey/); await act(async () => { r.at(30); }); expect(card('Shruti').querySelector('[aria-current="true"]')).toBeNull();
  });
  it('what was really said gives wrong words and names right for each; not typed is not 0', async () => {
    const { r } = await open(); await run(); expect(card('Android').textContent).not.toContain('%'); await type(/^What was really said/, 'Mira was brave'); await press('button', 'Work out the numbers');
    expect(card('Shruti').textContent).toContain('0 % wrong'); expect(card('Android').textContent).toContain('33 % wrong'); expect(card('Android').textContent).toContain('1 of 1 names right'); expect((await load(r.recorder, 'k1')).pieces[0].truth).toBe('Mira was brave');
  });
  it('a later run keeps what was really said and is measured by it', async () => { const { r } = await open(); await run(); await type(/^What was really said/, 'Mira was brave'); await press('button', 'Work out the numbers'); await run(); expect((await load(r.recorder, 'k1')).pieces[0].truth).toBe('Mira was brave'); expect(card('Android').textContent).toContain('33 % wrong'); });
  it('typed words are not lost when a result comes in before they are used', async () => { await open(); await run(); await type(/^What was really said/, 'Mira was'); await run(); expect(document.querySelector('textarea')!.value).toBe('Mira was'); });
  it('a later run that fails keeps the words of the run before and says so on the card', async () => { const says: Says = { shruti: 'mira was brave' }; await open(says); await run(); await press('button', /^Pick/, card('Shruti')); says.shruti = new Error('x'); await run(); expect(card('Shruti').textContent).toContain('brave'); expect(card('Shruti').textContent).toContain('★ Winner'); expect(card('Shruti').textContent).toContain('The last try failed: It failed on this phone.'); });
  it('one winner a piece, kept', async () => { const { r } = await open(); await run(); await press('button', /^Pick/, card('Shruti')); expect(card('Shruti').textContent).toContain('Winner'); await press('button', /^Pick/, card('Android')); expect(find('button', /^Winner/)).toHaveLength(1); expect((await load(r.recorder, 'k1')).pieces[0].results.map(x => x.row.winner)).toEqual([false, true]); });
  it('a phone without room: the result is shown, and it is said that it is not kept', async () => { const r = fakeRecorder(); await open(undefined, { r }); (r.recorder as Recorder).write = async () => { throw new Error('full'); }; await run(); expect(card('Shruti').textContent).toContain('brave'); expect(text()).toContain('not kept'); });
});

describe('the table', () => {
  it('pieces compared before are there again and can be opened', async () => { const { r } = await open(); await type(/^Start/, '10:00'); await press('radio', /^30 seconds/); await run(); await close(); await open(undefined, { r }); expect(find('region', /^Shruti/)).toHaveLength(0); await press('button', /^10:00 to 10:30/); expect(card('Shruti').textContent).toContain('brave'); });
  it('holds every result and is exported as numbers, without sound, words or names', async () => {
    const share = vi.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction', activityType: undefined }); await open(); await run(); await press('button', /^All results/); await until('the table', () => find('row', /./).length === 3); expect(one('table', /./).textContent).toContain('Little Stars');
    await press('button', 'Export the table'); const out = (share.mock.calls[0][0] as { message: string }).message; expect(out).toContain('Shruti'); for (const x of ['mira', 'brave', 'grey', 'little stars', '.wav']) expect(out.toLowerCase()).not.toContain(x);
  });
  it('empty: says so, nothing to export; an export that fails is said', async () => { await open(); await press('button', /^All results/); await until('the empty table', () => /Nothing was compared yet/.test(text())); expect(find('button', 'Export the table')).toHaveLength(0); await run(); vi.spyOn(Share, 'share').mockRejectedValue(new Error('x')); await until('the button', () => find('button', 'Export the table').length === 1); await press('button', 'Export the table'); expect(text()).toContain('could not be shared'); });
});
