// @vitest-environment happy-dom
// The Class listener's screens with stand-ins of recorder, hearing, summary and gate. Invented names only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
// Mocked on: the code stays and stays tested; as it is delivered it is off (switch.test.tsx, CONTRACT.md, decision 27).
vi.mock('../../../../listener/summary/switch', () => ({ AI_OFF: null, DRAFTS_OFF: null }));
import type { ClassInfo, Rating, Report } from '../../../../listener/core/types.ts';
import { Screens, type ScreensProps } from '../../../../listener/screens/index.tsx';
import { ability, ID, info, kept, LINES, line, phone, pieces, summary, transcript, utterances } from '../../../class-listener/screens/standin.ts';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 25; i++) await act(async () => { await Promise.resolve(); }); };
const mount = async () => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); };
beforeEach(mount); afterEach(async () => { await act(async () => { root.unmount(); }); });
type Phone = ReturnType<typeof phone>;
const show = async (p: Phone, more: Partial<ScreensProps> = {}) => { await act(async () => { root.render(<Screens {...p} {...more} />); }); await tick(); };
/** Closed and opened again: a new tree on the same phone. */
const again = async (p: Phone) => { await act(async () => { root.unmount(); }); await mount(); await show(p); };
const text = () => host.textContent ?? '', find = (role: string, name: string | RegExp) => [...host.querySelectorAll<HTMLElement>(`[role="${role}"]`)].filter(e => { const n = e.getAttribute('aria-label') ?? e.textContent ?? ''; return typeof name === 'string' ? n === name : name.test(n); });
const one = (role: string, name: string | RegExp) => { const all = find(role, name); expect(all.length, `${role} ${name} in: ${text().slice(0, 900)}`).toBeGreaterThan(0); return all[0]; };
const press = async (role: string, name: string | RegExp) => { const e = one(role, name); await act(async () => { e.click(); }); await tick(); };
const type = async (label: RegExp, value: string) => { const e = [...host.querySelectorAll<HTMLInputElement>('input,textarea')].find(x => label.test(x.getAttribute('aria-label') ?? ''))!; expect(e, String(label)).toBeTruthy(); await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, value); e.dispatchEvent(new Event('input', { bubbles: true })); }); };
const file = <T,>(p: Phone, name: string, id = ID): T => JSON.parse(p.files.get(`${id}/${name}`)!) as T;
const withSummary = (more: Record<string, string> = {}, i?: ClassInfo) => kept({ 'summary-shruti-rules.json': JSON.stringify(summary()), ...more }, i);
const open = async (p: Phone, more: Partial<ScreensProps> = {}) => { await show(p, more); await press('button', /^Open Tuesday/); };

describe('Start class', () => {
  const fill = async () => { await press('button', 'Start class'); await type(/^Class$/, 'Tuesday 5 pm'); await type(/^Names of the children/, 'Mira, Kabir\nMira ,Zoya'); };
  it('says invented names only and adults only, and greys out an engine with its reason', async () => {
    const p = phone(); await show(p); await press('button', 'Start class');
    expect(text()).toContain('Invented names only'); expect(text()).toContain('Adults only');
    const off = one('radio', /^IndicConformer Hindi/); expect(off.getAttribute('aria-disabled')).toBe('true'); expect(off.textContent).toContain('This phone has too little memory for it.');
    expect(one('radio', /^Shruti/).getAttribute('aria-checked')).toBe('true'); expect(text()).toContain('Sound stays on the phone');
    expect(p.called('cloud')).toHaveLength(0);
  });
  it('the box of names says that a first name is enough, and what two children with one name mean', async () => {
    await show(phone()); await press('button', 'Start class'); const hint = host.querySelector('[aria-label^="Names of the children"]')?.getAttribute('aria-label') ?? '';
    for (const part of ['With a comma between them.', 'First names are enough.', 'You may add a middle name and a surname.', 'If two children share the name you call, neither gets a line.']) expect(hint).toContain(part);
  });
  it('keeps the class on the phone before it records, asks for the microphone once, starts the engine with the names', async () => {
    const p = phone({ permission: 'refused', asked: 'granted' }); await show(p); await fill(); await press('button', 'Start the recording');
    const order = p.calls.map(c => c[0]); expect(order).toEqual(['ask', 'write', 'start', 'live']); const id = p.called('start')[0][1] as string;
    expect(file<ClassInfo>(p, 'class.json', id)).toMatchObject({ id, name: 'Tuesday 5 pm', children: ['Mira', 'Kabir', 'Zoya'], engine: 'shruti', ai: 'rules' });
    expect(p.called('live')[0].slice(1)).toEqual([id, 'shruti', ['Mira', 'Kabir', 'Zoya'], 'auto']); expect(text()).toContain('Listening');
  });
  it('greys out Start with its reason while a sentence of the coach is listened to, and gives it back after', async () => {
    let done = () => {}; const left: string[] = [], coachVoice = { state: async () => ({ ready: true, enrolled: false, why: null }), enrol: () => new Promise<{ ok: boolean; why: string | null }>(r => { done = () => r({ ok: true, why: null }); }), remove: async () => undefined, leave: async () => { left.push('leave'); } };
    const p = phone(); await show(p, { coachVoice }); await fill(); await press('button', 'Read the three sentences'); expect(text()).not.toContain('is being listened to'); await press('button', 'Read this sentence');
    expect(one('button', 'Start the recording').getAttribute('aria-disabled')).toBe('true'); expect(text()).toContain('A sentence is being listened to'); await press('button', 'Start the recording'); expect(p.called('start')).toHaveLength(0);
    await act(async () => { done(); }); await tick(); expect(text()).not.toContain('is being listened to'); expect(left).toEqual([]); await press('button', 'Start the recording'); expect(p.called('start')).toHaveLength(1); expect(left).toEqual(['leave']);
  });
  it('does not start twice on two quick taps', async () => { const p = phone(); await show(p); await fill(); const b = one('button', 'Start the recording'); await act(async () => { b.click(); b.click(); }); await tick(); expect(p.called('start')).toHaveLength(1); });
  it('says plainly when the microphone is refused, and keeps no class', async () => {
    const p = phone({ permission: 'refused', asked: 'blocked' }); await show(p); await fill(); await press('button', 'Start the recording');
    expect(text()).toContain('the phone does not ask again'); one('button', 'Open the settings'); expect(p.called('start')).toHaveLength(0); expect(p.files.size).toBe(0);
  });
  it('leaves no class behind when the recorder cannot start', async () => { const p = phone(); p.recorder.start = async () => { throw new Error('busy'); }; await show(p); await fill(); await press('button', 'Start the recording'); expect(text()).toContain('Nothing was recorded'); expect(p.files.size).toBe(0); });
  it('shows Stop, with the name of the class, when the recorder gave up but records after all', async () => {
    const p = phone(); let id = ''; p.recorder.start = async x => { id = x; throw new Error('slow'); }; await show(p); await fill(); await press('button', 'Start the recording'); expect(text()).toContain('Nothing was recorded');
    await act(async () => { p.say({ state: 'recording', classId: id, seconds: 4 }); }); await tick(); one('button', 'Stop the recording'); expect(text()).toContain('Tuesday 5 pm'); expect(file<ClassInfo>(p, 'class.json', id).name).toBe('Tuesday 5 pm'); expect(p.called('live')).toHaveLength(1);
  });
  it('goes on recording when only the engine fails, and says so', async () => { const p = phone(); p.hearing.live = async () => { throw new Error('no'); }; await show(p); await fill(); await press('button', 'Start the recording'); expect(text()).toContain('The recording goes on.'); one('button', 'Stop the recording'); });
  it('an engine that refuses the class says why, and the recording goes on', async () => { const p = phone(); p.hearing.live = async () => { throw new Error('IndicConformer hears Hindi only. Choose Hindi or mixed, or another engine'); }; await show(p); await fill(); await press('button', 'Start the recording'); expect(text()).toContain('The engine did not start, so no words come now. The recording goes on. IndicConformer hears Hindi only. Choose Hindi or mixed, or another engine.'); one('button', 'Stop the recording'); });
  it('IndicConformer is greyed out with the reason while English is chosen, also when it was chosen before', async () => {
    const p = phone({ abilities: [ability('shruti'), ability('indic', { languages: ['hi'] })] }); await show(p); await fill(); const indic = () => one('radio', /^IndicConformer/); await press('radio', /^IndicConformer/); expect(indic().getAttribute('aria-checked')).toBe('true');
    await press('radio', 'English'); expect(indic().getAttribute('aria-disabled')).toBe('true'); expect(indic().getAttribute('aria-checked')).toBe('false'); expect(indic().textContent).toContain('IndicConformer hears Hindi only. Choose Hindi or mixed, or another engine.'); expect(text()).not.toContain('No engine can run');
    await press('button', 'Start the recording'); expect(text()).toContain('Choose an engine first'); expect(p.called('start')).toHaveLength(0);
    await press('radio', 'Hindi and English mixed'); expect(indic().getAttribute('aria-disabled')).not.toBe('true'); await press('button', 'Start the recording'); expect(p.called('live')[0][2]).toBe('indic');
  });
  it('shows Stop as soon as the recorder runs, also while the engine is still starting; its note comes later', async () => {
    const p = phone(); let fail = () => {}; p.hearing.live = () => new Promise<void>((_, no) => { fail = () => no(new Error('no')); }); await show(p); await fill(); await press('button', 'Start the recording');
    one('button', 'Stop the recording'); expect(find('button', 'Back')).toHaveLength(0); expect(find('button', /^Delete/)).toHaveLength(0); expect(text()).not.toContain('The engine did not start');
    await act(async () => { fail(); }); await tick(); expect(text()).toContain('The engine did not start'); one('button', 'Stop the recording');
  });
  it('has no way back while the recorder is starting, and gives it back when that fails', async () => {
    const p = phone(); let fail = () => {}; p.recorder.start = () => new Promise<void>((_, no) => { fail = () => no(new Error('busy')); }); await show(p); await fill(); one('button', 'Back'); await press('button', 'Start the recording'); expect(find('button', 'Back')).toHaveLength(0);
    await act(async () => { fail(); }); await tick(); expect(text()).toContain('Nothing was recorded'); one('button', 'Back');
  });
  it('a start that is tried again within the same second is a class of its own, and it is seen', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-31T10:15:00.100Z') });
    try { const p = phone(), good = p.recorder.start; p.recorder.start = async () => { throw new Error('busy'); }; await show(p); await fill(); await press('button', 'Start the recording'); p.recorder.start = good; vi.setSystemTime(new Date('2026-12-31T10:15:00.900Z')); await press('button', 'Start the recording'); await press('button', 'Stop the recording'); await press('button', 'Back'); one('button', /^Open Tuesday/); } finally { vi.useRealTimers(); }
  });
  it('an engine whose sound leaves the phone cannot be chosen for a class, also when the last class had it', async () => {
    const p = phone({ files: kept({}, info({ engine: 'groq-whisper' })), abilities: [ability('groq-whisper', { stays: 'leaves' }), ability('shruti')] }); await show(p); await fill(); const cloud = () => one('radio', /^Whisper on Groq/);
    expect(cloud().getAttribute('aria-disabled')).toBe('true'); expect(cloud().getAttribute('aria-checked')).toBe('false'); expect(cloud().textContent).toContain('Sound would leave the phone'); await press('radio', /^Whisper on Groq/); expect(cloud().getAttribute('aria-checked')).toBe('false');
    await press('button', 'Start the recording'); expect(p.called('live')[0][2]).toBe('shruti');
  });
  it('an engine that does not know if the sound stays cannot be chosen for a class, also when the last class had it', async () => {
    const p = phone({ files: kept({}, info({ engine: 'android' })), abilities: [ability('android', { stays: 'unknown' }), ability('shruti')] }); await show(p); await fill(); const own = () => one('radio', /^Android/);
    expect(own().getAttribute('aria-disabled')).toBe('true'); expect(own().getAttribute('aria-checked')).toBe('false'); expect(own().textContent).toMatch(/not known if its sound stays/i); await press('radio', /^Android/); await press('button', 'Start the recording'); expect(p.called('live')[0][2]).toBe('shruti');
  });
  it('starts nothing when the only engine does not know if the sound stays', async () => { const p = phone({ abilities: [ability('android', { stays: 'unknown' })] }); await show(p); await fill(); await press('radio', /^Android/); expect(text()).toContain('No engine can run'); await press('button', 'Start the recording'); expect(p.called('start')).toHaveLength(0); });
  it('starts nothing when the only engine would send the sound away', async () => { const p = phone({ abilities: [ability('groq-whisper', { stays: 'leaves' })] }); await show(p); await fill(); await press('radio', /^Whisper on Groq/); await press('button', 'Start the recording'); expect(text()).toContain('Choose an engine first'); expect(p.called('start')).toHaveLength(0); });
  it('asks for the sign-in only when a cloud AI is wanted, and then offers it', async () => {
    const p = phone(); await show(p); await press('button', 'Start class'); expect(one('radio', /^Gemma 4 on Cloudflare/).getAttribute('aria-disabled')).toBe('true');
    await press('button', 'Use a cloud AI'); await type(/^E-mail/, 'founder@example.test'); await type(/^Password/, 'invented-word'); await press('button', 'Sign in');
    expect(one('radio', /^Gemma 4 on Cloudflare/).getAttribute('aria-disabled')).not.toBe('true'); expect(one('radio', /^GPT-OSS/).textContent).toContain('used up'); expect(text()).toContain('names hidden');
    expect(JSON.stringify([...p.files])).not.toContain('invented-word');
  });
  it('tells somebody who is not an Admin, and signs them out', async () => { const p = phone({ admin: false }); await show(p); await press('button', 'Start class'); await press('button', 'Use a cloud AI'); await type(/^E-mail/, 'a@example.test'); await type(/^Password/, 'x'); await press('button', 'Sign in'); expect(text()).toContain('not an Admin'); expect(p.called('signOut')).toHaveLength(1); });
  const INDIC = { ready: false, needs: 'download' as const, mb: 138, why: 'Hindi only. It first needs a file of 138 MB', languages: ['hi'] }, GET = /^Get it and use it \(138 MB\)\. IndicConformer Hindi$/;
  it('an engine that only needs a download does not look switched off; it is got after a tap only, and is then chosen by itself', async () => {
    const p = phone({ abilities: [ability('shruti'), ability('indic', INDIC)] }); let end = () => {}; const get = p.hearing.download; p.hearing.download = async (id, on) => { const a = await get(id, on); await new Promise<void>(r => { end = r; }); return a; };
    await show(p); await fill(); expect(p.called('download')).toHaveLength(0);
    const row = one('group', 'IndicConformer Hindi'); expect(row.getAttribute('aria-disabled')).toBeNull(); expect(row.textContent).toContain('Hindi only. It first needs a file of 138 MB. Use Wi-Fi.'); expect(row.textContent).toContain('Sound stays on the phone'); expect(find('radio', /^IndicConformer/)).toHaveLength(0);
    await press('button', GET); expect(one('button', 'Downloading… 50 %').getAttribute('aria-disabled')).toBe('true'); expect(one('radio', /^Shruti/).getAttribute('aria-checked')).toBe('true');
    await act(async () => { end(); }); await tick(); expect(one('radio', /^IndicConformer/).getAttribute('aria-checked')).toBe('true'); expect(find('button', GET)).toHaveLength(0);
    await press('button', 'Start the recording'); expect(p.called('live')[0][2]).toBe('indic');
  });
  it('English chosen while Hindi only came: it is there, and the engine that was chosen stays', async () => {
    const p = phone({ abilities: [ability('shruti'), ability('indic', INDIC)] }); let end = () => {}; const get = p.hearing.download; p.hearing.download = async (id, on) => { const a = await get(id, on); await new Promise<void>(r => { end = r; }); return a; };
    await show(p); await fill(); await press('button', GET); await press('radio', 'English'); await act(async () => { end(); }); await tick(); expect(one('radio', /^Shruti/).getAttribute('aria-checked')).toBe('true'); expect(one('radio', /^IndicConformer/).getAttribute('aria-disabled')).toBe('true');
  });
  it.each([['breaks off', async () => { throw new Error('no'); }], ['ends without the language, as Android answers', async () => ability('indic', INDIC)]])('a download that %s says so, and can be tried again', async (_how, fails) => {
    const p = phone({ abilities: [ability('shruti'), ability('indic', INDIC)] }), good = p.hearing.download; p.hearing.download = fails; await show(p); await press('button', 'Start class'); await press('button', GET);
    expect(text()).toContain('The download did not finish. Check the internet and try again.'); expect(one('radio', /^Shruti/).getAttribute('aria-checked')).toBe('true');
    p.hearing.download = good; await press('button', GET); expect(text()).not.toContain('did not finish'); expect(one('radio', /^IndicConformer/).getAttribute('aria-checked')).toBe('true');
  });
  it('the only engine still needs its download: the screen says get it first, not that none can run', async () => { await show(phone({ abilities: [ability('indic', INDIC)] })); await press('button', 'Start class'); expect(text()).not.toContain('No engine can run'); expect(text()).toContain('Get an engine first'); });
  /** A phone whose downloads end when the test says so. */
  const slow = (abilities: ReturnType<typeof ability>[], gives = ability('indic', { languages: ['hi'] })) => { const p = phone({ abilities }), ends: (() => void)[] = []; p.hearing.download = async (id, on) => { p.calls.push(['download', id]); on(0.5); await new Promise<void>(r => { ends.push(r); }); return gives; }; return { p, end: async () => { await act(async () => { for (const e of ends) e(); }); await tick(); } }; };
  const on = (name: RegExp) => one('radio', name).getAttribute('aria-checked') === 'true', STAYS_HERE = 'No sound and no words leave it';
  it.each([['there already', { languages: ['hi'] }], ['still to be got', INDIC]])('only a Hindi engine, %s, and English chosen: never said that no engine can run', async (_how, more) => {
    await show(phone({ abilities: [ability('indic', more)] })); await press('button', 'Start class'); await press('radio', 'English'); expect(text()).not.toContain('No engine can run'); expect(text()).toContain('No engine here can write down English. Choose another language.');
  });
  it('the only engine arrives while English is on: not chosen for English, and chosen when the coach goes back to Hindi', async () => {
    const { p, end } = slow([ability('indic', INDIC)]); await show(p); await fill(); await press('button', GET); await press('radio', 'English'); await end(); expect(on(/^IndicConformer/)).toBe(false); expect(text()).not.toContain('No engine can run');
    await press('radio', 'Hindi'); expect(on(/^IndicConformer/)).toBe(true); expect(text()).not.toContain('Without one a class cannot');
  });
  it('another engine picked during the download stays chosen when it ends', async () => {
    const { p, end } = slow([ability('shruti'), ability('android'), ability('indic', INDIC)]); await show(p); await fill(); await press('button', GET); await press('radio', /^Android/); await end(); expect(on(/^Android/)).toBe(true); expect(on(/^IndicConformer/)).toBe(false); expect(one('radio', /^IndicConformer/).getAttribute('aria-disabled')).not.toBe('true');
  });
  it('two taps in one tick start one download', async () => { const { p } = slow([ability('shruti'), ability('indic', INDIC)]); await show(p); await press('button', 'Start class'); const b = one('button', GET); await act(async () => { b.click(); b.click(); }); await tick(); expect(p.called('download')).toHaveLength(1); });
  it('left and come back during a download: its progress is still there, no second one starts, and at its end it is chosen', async () => {
    const { p, end } = slow([ability('shruti'), ability('indic', INDIC)]); await show(p); await press('button', 'Start class'); await press('button', GET); await press('button', 'Back'); await press('button', 'Start class');
    await press('button', 'Downloading… 50 %'); expect(find('button', GET)).toHaveLength(0); expect(p.called('download')).toHaveLength(1); await end(); expect(on(/^IndicConformer/)).toBe(true); expect(find('button', /^Downloading/)).toHaveLength(0);
  });
  it('a download that ends while the screen is closed: the engine is chosen when it opens again', async () => { const { p, end } = slow([ability('shruti'), ability('indic', INDIC)]); await show(p); await press('button', 'Start class'); await press('button', GET); await press('button', 'Back'); await end(); await press('button', 'Start class'); expect(on(/^IndicConformer/)).toBe(true); });
  it.each(['unknown', 'leaves'] as const)('a download that ends ready but with its sound "%s" is never chosen', async stays => {
    const { p, end } = slow([ability('indic', INDIC)], ability('indic', { stays })); await show(p); await fill(); await press('button', GET); await end(); expect(on(/^IndicConformer/)).toBe(false); expect(one('radio', /^IndicConformer/).getAttribute('aria-disabled')).toBe('true'); await press('button', 'Start the recording'); expect(p.called('start')).toHaveLength(0);
  });
  it('by every download button stands that no sound and no words leave the phone', async () => {
    await show(phone({ abilities: [ability('shruti'), ability('indic', INDIC), ability('android', { ready: false, needs: 'download', why: 'Hindi must first be downloaded' })] })); await press('button', 'Start class'); const all = find('button', /^Get it and use it/); expect(all).toHaveLength(2); for (const b of all) expect(b.closest('[role="group"]')!.textContent).toContain(STAYS_HERE);
  });
  it('shows languages by name, never by code, and the other phone’s engines in one line without a row', async () => {
    await show(phone({ abilities: [ability('apple-speech', { ready: false, why: 'Only on an iPhone', languages: [] }), ability('shruti', { ready: false, why: 'There is no build for this kind of processor' }), ability('android', { languages: ['cmn-Hans-CN', 'de-DE', 'en-IN', 'en-US', 'hi-IN'] })] })); await press('button', 'Start class');
    expect(one('radio', /^Android/).textContent).toContain('Languages: Hindi, English (India), English'); expect(text()).not.toMatch(/cmn|de-DE|en-US/);
    expect(find('radio', /^Apple/)).toHaveLength(0); expect(text()).toContain('Not for this kind of phone: Apple SpeechTranscriber.'); expect(text()).not.toContain('Only on an iPhone');
    const at = (r: RegExp) => one('radio', r); expect(at(/^Android/).compareDocumentPosition(at(/^Shruti/)) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });
  it('shows what is not built yet as not built yet', async () => { await show(phone()); await press('button', 'Start class'); expect(one('radio', /^The phone’s own AI/).textContent).toContain('Not built yet'); expect(text()).toContain('Not built yet. All speech'); });
  it('fills in the answers of the last class', async () => { await show(phone({ files: withSummary() })); await press('button', 'Start class'); expect([...host.querySelectorAll<HTMLInputElement>('input,textarea')].map(e => e.value)).toContain('Mira, Kabir, Zoya'); });
});

describe('Listening', () => {
  const running = (more = {}) => phone({ files: kept(), status: { state: 'recording', classId: ID, seconds: 754, level: 0.4 }, transcript: null, ...more });
  it('comes back to the running class after the app was closed and opened again, with the last words', async () => {
    const p = running({ transcript: transcript(48) }); await show(p); expect(text()).toContain('Tuesday 5 pm'); expect(text()).toContain('12:34'); expect(text()).toContain('मीरा');
    await act(async () => { p.say({ seconds: 760, level: 0.8 }); }); expect(text()).toContain('12:40'); expect(one('progressbar', 'Loudness').getAttribute('aria-valuenow')).toBe('80');
    await again(p); expect(text()).toContain('12:40'); expect(p.called('start')).toHaveLength(0);
  });
  it('shows the last words as they come, a word that changes only once, and the engine that really runs', async () => {
    const p = running(); await show(p); const [u] = utterances(4); await act(async () => { p.hears({ ...u, words: u.words.slice(0, 2) }, false); p.hears(u, true); });
    expect(text().split('मीरा').length - 1).toBe(1); expect(text()).toContain('Shruti (cactus 4.2.2)'); expect(text()).toContain('Sound stays on the phone');
  });
  it('says when a call has the microphone and how much is missing', async () => { const p = running(); await show(p); await act(async () => { p.say({ state: 'silenced', missing: 34 }); }); expect(text()).toContain('A call or another app has the microphone'); expect(text()).toContain('Missing so far: 34 s'); });
  it.each([['phone-full', 'no room left'], ['battery', 'battery was nearly empty'], ['microphone-lost', 'microphone was lost'], ['error', 'fault in the recorder']] as const)('says clearly that it stopped by itself: %s', async (reason, words) => {
    const p = running(); await show(p); await act(async () => { p.say({ state: 'stopped', reason }); }); expect(text()).toContain(words); expect(find('button', 'Stop the recording')).toHaveLength(0); await press('button', 'See the summary'); one('tab', 'Summary');
  });
  it('stops with one tap; then the summary is there by itself with the time it took', async () => {
    const p = running({ transcript: transcript() }); await show(p); await press('button', 'Stop the recording');
    expect(p.calls.map(c => c[0]).filter(n => ['stop', 'stopLive', 'summarise'].includes(n))).toEqual(['stop', 'stopLive', 'summarise']); expect(text()).toContain('Mira rolled well.');
    expect(file<Report>(p, 'report.json').summaryReadyAfter).toBeTypeOf('number'); expect(p.files.has(`${ID}/summary-shruti-rules.json`)).toBe(true);
  });
  it('keeps the button when the recorder does not stop', async () => { const p = running(); p.recorder.stop = async () => { throw new Error('no'); }; await show(p); await press('button', 'Stop the recording'); expect(text()).toContain('could not be stopped'); one('button', 'Stop the recording'); });
  it('has a way out when the engine never finishes, and goes there only once', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const p = running({ transcript: transcript() }); let end = () => {}; p.hearing.stopLive = () => new Promise<void>(done => { end = done; }); await show(p); await press('button', 'Stop the recording'); expect(text()).toContain('Finishing…'); expect(find('button', 'Go on without the last words')).toHaveLength(0);
      await act(async () => { vi.advanceTimersByTime(20_000); }); await press('button', 'Go on without the last words'); one('tab', 'Summary'); await press('button', 'Back'); await act(async () => { end(); }); await tick(); expect(find('tab', 'Summary')).toHaveLength(0); one('button', 'Start class');
    } finally { vi.useRealTimers(); }
  });
  it('offers no way out while the recorder itself has not stopped', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try { const p = running(); p.recorder.stop = () => new Promise<void>(() => {}); await show(p); await press('button', 'Stop the recording'); await act(async () => { vi.advanceTimersByTime(60_000); }); expect(find('button', 'Go on without the last words')).toHaveLength(0); } finally { vi.useRealTimers(); }
  });
  it('in the list the class that is being recorded has no Delete, only the way to it', async () => {
    const p = running(), status = p.recorder.status; p.recorder.status = async () => { throw new Error('not yet'); }; const first = p.recorder.recovered; p.recorder.recovered = async () => { p.recorder.status = status; return first(); }; await show(p);
    expect(text()).toContain('It is being recorded now'); expect(find('button', /^Delete/)).toHaveLength(0); expect(find('button', /^Open Tuesday/)).toHaveLength(0); await press('button', /^Go to the recording/); one('button', 'Stop the recording');
  });
  it('names a class that was cut off by a kill, and opens what is safe', async () => { const p = phone({ files: kept(), recovered: [ID] }); await show(p); expect(text()).toContain('cut off'); expect(text()).toContain('safe: 1:00'); await press('button', /that was cut off$/); expect(text()).toContain('Mira rolled well.'); });
  it('says why the last class ended while the app was closed', async () => { await show(phone({ files: kept(), status: { state: 'stopped', classId: ID, reason: 'battery' } })); expect(text()).toContain('battery was nearly empty'); });
});

describe('Summary', () => {
  it('shows (a) to (f) in their order, each line with its exact words, and says it is a draft', async () => {
    await open(phone({ files: withSummary() })); const t = text(), at = ['Draft: nothing is saved to a child or sent to a parent', 'What was done', 'What worked', 'What was hard', 'Each child', 'Important moments', 'Injury: Kabir', 'For the next class', 'Drafts for parents', 'Draft for Mira', 'Nothing heard about', 'Zoya'].map(x => t.indexOf(x));
    expect(at.every(x => x >= 0), String(at)).toBe(true); expect([...at].sort((a, b) => a - b)).toEqual(at); for (const l of LINES) expect(t).toContain(`Exact words: “${l.quote}”`);
  });
  it('shows beside each quote everything that was said there, and says so when those words are not there any more', async () => {
    const quote = 'बहुत अच्छा', l = [line('1', { quote, part: 'parent', child: 'Mira', /* the first of its two moments */ from: 0.4, to: 1.2, utterances: ['u0', 'u3'] }), line('2', { quote, utterances: ['u0', 'gone'] })], t = transcript(), said = (n: number) => t.utterances[n].words.map(x => x.text).join(' ');
    await open(phone({ files: kept({ 'summary-shruti-rules.json': JSON.stringify(summary({ lines: l })) }), transcript: t }));
    expect(text()).toContain(`All that was said there: “${said(0)} … ${said(3)}”`); expect(text().split('All that was said there').length - 1).toBe(1); expect(text()).toContain('The words of this moment are not on the phone any more.');
  });
  it('stores a rating under the AI whose summary is shown, never under the other one', async () => {
    const ai = 'groq-feedback' as const, p = phone({ files: withSummary({ [`summary-shruti-${ai}.json`]: JSON.stringify(summary({ ai })) }) }), right = () => one('radiogroup', 'My rating: Mira rolled well.').querySelectorAll<HTMLElement>('[role=radio]')[0], tap = async () => { await act(async () => { right().click(); }); await tick(); };
    await open(p); await press('radio', /^GPT-OSS 120B on Groq$/); await tap(); expect(file<Rating[]>(p, 'ratings.json')).toEqual([{ engine: 'shruti', ai, line: '4', verdict: 'right' }]);
    await press('radio', /^Fixed rules, no AI$/); expect(right().getAttribute('aria-checked')).toBe('false'); await tap(); expect(file<Rating[]>(p, 'ratings.json')).toEqual([{ engine: 'shruti', ai, line: '4', verdict: 'right' }, { engine: 'shruti', ai: 'rules', line: '4', verdict: 'right' }]);
  });
  it('has a mark for the emulator only once a summary is there', async () => {
    await open(phone({ files: withSummary() })); expect(host.querySelector('[data-testid="summary"]')?.textContent).toContain('What was done');
    await act(async () => { root.unmount(); }); await mount(); await open(phone({ files: kept(), transcript: null })); expect(host.querySelector('[data-testid="summary"]')).toBeNull();
  });
  it('plays exactly the moment of a line, and pauses it', async () => {
    const p = phone({ files: withSummary() }); await open(p); await press('button', /^Hear the moment at 0:11: Kabir hurt/); expect(p.called('play')[0].slice(1)).toEqual([ID, 11, 12]);
    await press('button', 'Pause'); expect(p.called('pause')).toHaveLength(1); await act(async () => { p.plays(12, false); }); expect(find('button', 'Pause')).toHaveLength(0);
  });
  it('says when a moment cannot be played', async () => { const p = phone({ files: withSummary() }); p.recorder.play = async () => { throw new Error('gone'); }; await open(p); await press('button', /^Hear the moment at 0:11/); expect(text()).toContain('could not be played'); });
  it('keeps my rating of each line, also after the app was closed; a second tap takes it away', async () => {
    const p = phone({ files: withSummary() }); await open(p); const group = () => one('radiogroup', 'My rating: Mira rolled well.'), tap = async (n: number) => { await act(async () => { group().querySelectorAll<HTMLElement>('[role=radio]')[n].click(); }); await tick(); };
    await tap(2); expect(file<Rating[]>(p, 'ratings.json')).toEqual([{ engine: 'shruti', ai: 'rules', line: '4', verdict: 'wrong-child' }]); await tap(0); expect(file<Rating[]>(p, 'ratings.json')).toEqual([{ engine: 'shruti', ai: 'rules', line: '4', verdict: 'right' }]);
    await again(p); await press('button', /^Open Tuesday/); expect(group().querySelectorAll('[role=radio]')[0].getAttribute('aria-checked')).toBe('true'); await tap(0); expect(file<Rating[]>(p, 'ratings.json')).toEqual([]);
  });
  it('offers "wrong child" only where a child is named', async () => { await open(phone({ files: withSummary() })); expect(one('radiogroup', 'My rating: The class did forward rolls.').querySelectorAll('[role=radio]')).toHaveLength(2); });
  it('takes what is missing in my words, and lets me take it back', async () => {
    const p = phone({ files: withSummary() }); await open(p); await press('button', 'Add something that is missing'); await type(/^What is missing/, 'Zoya held the balance'); await press('button', 'Add what is missing');
    expect(file<Rating[]>(p, 'ratings.json')).toEqual([{ engine: 'shruti', ai: 'rules', line: null, verdict: 'missing', part: 'child', text: 'Zoya held the balance' }]); await press('button', 'Remove: Zoya held the balance'); expect(file<Rating[]>(p, 'ratings.json')).toEqual([]);
  });
  it('shows the exact text that was sent, and says so when nothing was', async () => {
    const body = '{"children":["Child A"],"passages":[{"n":1,"text":"Child A rolled"}]}', ai = 'groq-feedback' as const, i = info({ ai });
    await open(phone({ files: kept({ 'summary-shruti-groq-feedback.json': JSON.stringify(summary({ ai, sent: [{ ai, body, bytesOut: 1200, bytesIn: 300, ms: 2100 }] })) }, i) })); expect(text()).not.toContain(body); await press('button', 'See what was sent'); expect(text()).toContain(body); expect(text()).toContain('Sent 1.2 KB');
    await again(phone({ files: withSummary() })); await press('button', /^Open Tuesday/); await press('button', 'See what was sent'); expect(text()).toContain('Nothing was sent. This was written on the phone.');
  });
  it.each([[0, 'Prepared, not sent'], [1200, 'May have been sent: 1.2 KB. No answer came back']])('a request of %s bytes without an answer: "%s"', async (bytesOut, says) => {
    const ai = 'groq-feedback' as const; await open(phone({ files: kept({ 'summary-shruti-groq-feedback.json': JSON.stringify(summary({ ai, sent: [{ ai, body: 'x', bytesOut, bytesIn: 0, ms: 100 }] })) }, info({ ai })) })); await press('button', 'See what was sent'); expect(text()).toContain(says); expect(text()).not.toMatch(/Sent \d/);
  });
  it('what the checks took out has its time and can be heard; a line without a moment has no button', async () => {
    const p = phone({ files: kept({ 'summary-shruti-rules.json': JSON.stringify(summary({ dropped: [{ text: 'kabir ka racket pakdo', why: 'not understood', from: 71, to: 73.5 }, { text: 'Mira is the best.', why: 'It compares children' }] })) }) }); await open(p); await press('button', /^See what our checks removed: 2 lines/);
    expect(text()).toContain('▶ Hear 1:11'); expect(text()).toContain('not understood'); expect(text()).toContain('It compares children'); expect(find('button', /^Hear the moment at .*Mira is the best/)).toEqual([]); await press('button', /^Hear the moment at 1:11: kabir ka racket pakdo/); expect(p.called('play')[0].slice(1)).toEqual([ID, 71, 73.5]);
  });
  it('shows the note when the rules had to answer, and what the checks removed', async () => { await open(phone({ files: kept({ 'summary-shruti-rules.json': JSON.stringify(summary({ note: 'There was no network, so the rules wrote this.', dropped: [{ text: 'Mira is the best.', why: 'It compares children' }] })) }) })); expect(text()).toContain('no network'); await press('button', /^See what our checks removed: 1 line/); expect(text()).toContain('It compares children'); });
  it('does not say that an AI wrote what the rules wrote in its place', async () => { await open(phone({ files: kept({ 'summary-shruti-groq-feedback.json': JSON.stringify(summary({ ai: 'groq-feedback', note: 'The fixed rules wrote this.' })) }, info({ ai: 'groq-feedback' })) })); expect(text()).toContain('Asked: GPT-OSS 120B on Groq. Written by: Fixed rules, no AI'); });
  it('writes by itself when there is none, and offers to try again when it fails', async () => {
    const p = phone({ files: kept() }), good = p.summarise; let works = false; p.summarise = (...a) => { if (!works) throw new Error('no'); return good(...a); }; await open(p); expect(text()).toContain('could not write the summary'); works = true; await press('button', 'Try again'); expect(text()).toContain('Mira rolled well.');
  });
  it('keeps ratings apart for each AI, and drops those of lines that are written again', async () => {
    const other: Rating = { engine: 'shruti', ai: 'groq-feedback', line: '1', verdict: 'wrong' }, p = phone({ files: withSummary({ 'ratings.json': JSON.stringify([{ engine: 'shruti', ai: 'rules', line: '1', verdict: 'right' }, other]) }) });
    await open(p); await press('button', 'Write it with another AI'); await press('button', 'Write with Fixed rules, no AI'); expect(file<Rating[]>(p, 'ratings.json')).toEqual([other]);
  });
  it('writes nothing when no words were heard, and says so', async () => { const p = phone({ files: kept(), transcript: null }); await open(p); expect(text()).toContain('No words were heard'); expect(p.called('summarise')).toHaveLength(0); });
});

describe('Transcript', () => {
  const nineThousand = transcript(9000);
  it('draws only a small part of 9,000 words', async () => { await open(phone({ files: withSummary(), transcript: nineThousand })); await press('tab', 'Transcript'); expect(text()).toContain('9000 words'); const n = host.querySelectorAll('[role=button]').length; expect(n).toBeGreaterThan(50); expect(n).toBeLessThan(900); });
  it('plays a tapped word, and follows the sound', async () => {
    const p = phone({ files: withSummary(), transcript: nineThousand }); await open(p); await press('tab', 'Transcript'); await press('button', 'अच्छा'); expect(p.called('play')[0].slice(1)).toEqual([ID, 0.8, undefined]);
    await act(async () => { p.plays(1.7, true); }); const now = host.querySelectorAll('[aria-current=true]'); expect(now).toHaveLength(1); expect(now[0].textContent).toContain('देखो');
  });
  it('marks a doubtful word with a sign and a word for the screen reader, not by colour alone', async () => { await open(phone({ files: withSummary() })); await press('tab', 'Transcript'); expect(one('button', /, doubtful$/).textContent).toContain('?'); });
  it('names the stretches that were not heard', async () => { await open(phone({ files: withSummary(), transcript: transcript(48, { gaps: [{ from: 60, to: 95, why: 'A call had the microphone.' }] }) })); await press('tab', 'Transcript'); expect(text()).toContain('Not heard from 1:00 to 1:35: A call had the microphone.'); });
  it('offers to hear again while recorded sound was not heard, adds only what is missing, and offers to write the older summary again', async () => {
    const whole = { to: 60, gaps: [{ from: 25, to: 40, why: 'It broke off.' }] }, p = phone({ files: withSummary(), transcript: transcript(120, whole) }), more = utterances(120).slice(0, 1).map(u => ({ ...u, from: 52, to: 54, words: [{ ...u.words[0], text: 'शाबाश', from: 52, to: 53 }] }));
    p.hearing.run = async () => transcript(0, { to: 60, utterances: more }); await open(p); expect(find('button', 'Write it again')).toHaveLength(0); await press('tab', 'Transcript'); expect(text()).toContain('15 s of the recording was not heard'); await press('button', 'Write the words from the recording');
    expect(text()).toContain('1 word was added'); expect(text()).toContain('121 words'); expect(find('button', 'Write the words from the recording')).toHaveLength(0); await press('button', 'Open the summary'); expect(text()).toContain('Words were added after this summary was made');
    await again(p); await press('button', /^Open Tuesday/); await press('button', 'Write it again'); expect(p.called('summarise')).toHaveLength(1); expect(text()).not.toContain('Words were added after this summary was made');
  });
  it('says so when nothing new was heard', async () => { const p = phone({ files: withSummary(), pieces: pieces(3600) }); p.hearing.run = async () => transcript(0, { to: 3600, gaps: [{ from: 0, to: 3600, why: 'It broke off.' }] }); await open(p); await press('tab', 'Transcript'); await press('button', 'Write the words from the recording'); expect(text()).toContain('Nothing new was heard'); expect(text()).toContain('48 words'); one('button', 'Write the words from the recording'); });
  it('says why an engine whose sound may leave the phone does not hear it again', async () => {
    const p = phone({ files: withSummary({}, info({ engine: 'android' })), pieces: pieces(3600) }); await open(p); await press('tab', 'Transcript'); await press('button', 'Write the words from the recording'); expect(text()).toContain('This phone’s recogniser may use the internet.'); expect(text()).toContain('The recording is safe'); expect(text()).not.toContain('Nothing new was heard'); expect(p.called('run')).toHaveLength(0); one('button', 'Write the words from the recording');
  });
  it('does not offer it when all was heard', async () => { await open(phone({ files: withSummary(), transcript: transcript(48, { to: 60 }) })); await press('tab', 'Transcript'); expect(find('button', 'Write the words from the recording')).toHaveLength(0); });
  it('can hear a class without words from its recording', async () => { const p = phone({ files: kept(), transcript: null }); await open(p); await press('tab', 'Transcript'); await press('button', 'Write the words from the recording'); expect(p.called('run')[0].slice(1, 5)).toEqual([ID, 'shruti', 0, 60]); expect(p.files.get(`${ID}/words-shruti.jsonl`)!.trim().split('\n')).toHaveLength(2); expect(p.called('summarise')).toHaveLength(1); });
});

describe('Report, compare, delete', () => {
  it('shows the figures and exports them without a name', async () => {
    const p = phone({ files: withSummary() }), give = vi.fn(async (_: string) => {}); await open(p, { give, app: '0.1.0' }); await press('tab', 'Report'); expect(text()).toContain('no sound, no words of the class, no names of children'); await press('button', 'Export the report');
    const out = give.mock.calls[0][0]; expect(out).toContain('Battery used: 10 %'); expect(out).not.toMatch(/Mira|Kabir|Zoya|Tuesday|मीरा/); expect(file<Report>(p, 'report.json').classId).toBe(ID);
  });
  it('opens the Compare screen that is put in only for somebody who is signed in as Admin, with the class, and says so when there is none', async () => {
    const Compare = vi.fn((x: { info: ClassInfo }) => <div>{`compare ${x.info.id}`}</div>); await open(phone({ files: withSummary() }), { Compare }); await press('tab', 'Compare'); expect(Compare).not.toHaveBeenCalled();
    await press('button', 'Sign in to compare'); expect(Compare).not.toHaveBeenCalled(); await type(/^E-mail/, 'founder@example.test'); await type(/^Password/, 'invented-word'); await press('button', 'Sign in'); expect(text()).toContain(`compare ${ID}`);
    await press('button', 'Sign out'); expect(text()).not.toContain(`compare ${ID}`);
    await again(phone({ files: withSummary() })); await press('button', /^Open Tuesday/); await press('tab', 'Compare'); expect(text()).toContain('not in this version');
  });
  it('a sign-in that could not be removed is said and never called signed out: Compare is shut, and Sign out can be tried again', async () => {
    const Compare = vi.fn(() => <>{'compare is open'}</>), p = phone({ files: withSummary(), signedIn: true }), good = p.gate.signOut; p.gate.signOut = async () => { throw new Error('stuck'); }; await open(p, { Compare }); await press('tab', 'Compare'); await press('button', 'Sign in to compare'); expect(text()).toContain('compare is open');
    for (let i = 0; i < 2; i++) { await press('button', /^Sign out/); expect(text()).toContain('it is still on this phone'); expect(text()).not.toMatch(/signed (in|out)\b/i); expect(text()).not.toContain('compare is open'); expect(find('button', 'Sign in to compare')).toHaveLength(0); }
    p.gate.signOut = good; await press('button', /^Sign out/); expect(text()).not.toContain('still on this phone'); one('button', 'Sign in to compare');
  });
  it.each([['the gate says so', 'gate'], ['the screen signs them out', 'screen']])('the same for an account that is not an Admin: %s', async (_n, who) => {
    const p = phone({ admin: false }); if (who === 'gate') p.gate.signIn = async () => ({ ok: false, code: 'NOT_SIGNED_OUT' }); p.gate.signOut = async () => { throw new Error('stuck'); }; await show(p); await press('button', 'Start class'); await press('button', 'Use a cloud AI'); await type(/^E-mail/, 'a@example.test'); await type(/^Password/, 'x'); await press('button', 'Sign in');
    expect(text()).toContain('it is still on this phone'); one('button', /^Sign out/); expect(one('radio', /^Gemma 4 on Cloudflare/).getAttribute('aria-disabled')).toBe('true');
  });
  it('keeps Compare shut for an account that is not an Admin', async () => { const Compare = vi.fn(() => null); await open(phone({ files: withSummary(), admin: false }), { Compare }); await press('tab', 'Compare'); await press('button', 'Sign in to compare'); await type(/^E-mail/, 'a@example.test'); await type(/^Password/, 'x'); await press('button', 'Sign in'); expect(text()).toContain('not an Admin'); expect(Compare).not.toHaveBeenCalled(); });
  it('deletes one class only after a second tap', async () => { const p = phone({ files: withSummary() }); await show(p); await press('button', /^Delete Tuesday/); expect(p.called('remove')).toHaveLength(0); expect(text()).toContain('cannot be undone'); await press('button', 'Delete'); expect(p.called('remove')).toHaveLength(1); expect(text()).toContain('No class yet'); });
  it('deletes all, the voice sample too', async () => { const p = phone({ files: { ...withSummary(), ...kept({}, info({ id: 'c-2', name: 'Friday' })) } }); await show(p); await press('button', 'Delete all'); expect(text()).toContain('voice sample'); await press('button', 'Delete everything'); expect(p.called('removeAll')).toHaveLength(1); expect(p.files.size).toBe(0); });
  it('a summary that is ready after its class was deleted is not written', async () => {
    const p = phone({ files: kept() }); let ready = () => {}; p.summarise = () => new Promise(done => { ready = () => done(summary({ lines: [line('9')] })); }); await open(p); await press('button', 'Delete this class'); await press('button', 'Delete'); await act(async () => { ready(); }); await tick(); expect(p.files.size).toBe(0);
  });
  it('says so when deleting fails, and the class stays', async () => { const p = phone({ files: withSummary() }); p.recorder.remove = async () => { throw new Error('no'); }; await show(p); await press('button', /^Delete Tuesday/); await press('button', 'Delete'); expect(text()).toContain('could not be deleted'); expect(p.files.size).toBeGreaterThan(0); });
});

it('every button on every screen has a name and is at least 44 points high and wide', async () => {
  const small = () => [...host.querySelectorAll<HTMLElement>('[role=button],[role=radio],[role=tab]')].filter(e => { const g = getComputedStyle(e); return !(e.getAttribute('aria-label') ?? '').trim() || parseFloat(g.minHeight) < 44 || (e.getAttribute('role') !== 'radio' && parseFloat(g.minWidth) < 44); }).map(e => e.outerHTML.slice(0, 200));
  const p = phone({ files: withSummary() }); await show(p); expect(small()).toEqual([]); await press('button', 'Start class'); expect(small()).toEqual([]); await press('button', 'Back'); await press('button', /^Open Tuesday/); for (const t of ['Summary', 'Transcript', 'Compare', 'Report']) { await press('tab', t); expect(small(), t).toEqual([]); }
});
