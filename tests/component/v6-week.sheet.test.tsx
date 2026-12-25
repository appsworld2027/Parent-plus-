// @vitest-environment happy-dom
// V6.4, the class sheet: Voice, Photo and Text in the same three steps (CHG-11, 12; V6-R-50 to 60). The services are stand-ins; the sheet is the real one. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
const picker = vi.hoisted(() => ({ launchImageLibraryAsync: vi.fn() }));
vi.mock('expo-image-picker', () => picker);
import { ClassSheet, type SheetServices } from '../../src/v6/week/ClassSheet';
import type { Draft } from '../../src/v6/week/drafts';
import { ShellContext, type Shell } from '../../src/v6/shell/context';
import type { Sitting } from '../../src/v6/week/week';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { vi.useFakeTimers(); picker.launchImageLibraryAsync.mockReset(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); vi.unstubAllGlobals(); });
const all = () => document.body, words = () => all().textContent ?? '', find = (label: string) => (all().querySelector(`[aria-label="${label}"]`) ?? [...all().querySelectorAll('[role=button],button')].find(e => e.textContent === label)) as HTMLElement;
const tap = async (label: string) => { const at = find(label); if (!at) throw new Error(`no "${label}" in: ${words()}`); await act(async () => { at.click(); }); }, wait = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
const type = (box: HTMLElement, text: string) => act(async () => { Object.getOwnPropertyDescriptor(box.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype, 'value')!.set!.call(box, text); box.dispatchEvent(new Event('input', { bubbles: true })); });
const draft = (d: Partial<Draft>): Draft => ({ name: 'Beginners', days: ['Mon', 'Wed'], start: '16:00', end: null, place: null, chk: {}, ...d });
const blob = { blob: new Blob(['x']), seconds: 3, mime: 'audio/webm' };
const engine = () => ({ start: vi.fn(async () => undefined), stop: vi.fn(async () => blob), cancel: vi.fn() });
const hold = vi.fn(), shell = { hold } as unknown as Shell;
async function show(way: 'voice' | 'photo' | 'text', over: Partial<SheetServices> = {}, week: Sitting[] = []) {
  const services: SheetServices = { engine: engine(), hear: vi.fn(async () => ({ words: 'Beginners Monday and Wednesday at 4' })), see: vi.fn(async () => ({ words: 'Mon Wed 4 Beginners' })), read: vi.fn(async () => [draft({})]), ...over }, on = { close: vi.fn(), manual: vi.fn(), way: vi.fn(), save: vi.fn() };
  const Host = () => { const [now, setNow] = React.useState(way); return <ShellContext.Provider value={shell}><ClassSheet way={now} academy="a" week={week} services={services} onWay={w => { on.way(w); setNow(w); }} onClose={on.close} onManual={on.manual} onSave={on.save} /></ShellContext.Provider>; };
  await act(async () => { root.render(<Host />); }); await wait(1); return { services, on };
}
const write = async (text = 'Beginners Monday and Wednesday at 4 pm', over: Partial<SheetServices> = {}, week: Sitting[] = []) => { const r = await show('text', over, week); await type(find('Your classes in your own words'), text); await tap('Set up my classes'); await wait(2700); return r; };
const step = () => all().querySelector('[aria-current=step]')?.textContent;

describe('Tell us in your words', () => {
  it('is a named dialog whose text box has the focus, and cannot go on while it is empty', async () => {
    const { services } = await show('text'); expect(all().querySelector('[role=dialog]')!.getAttribute('aria-label')).toBe('Tell us in your words'); expect(step()).toBe('Write');
    expect(document.activeElement).toBe(find('Your classes in your own words')); expect(find('Set up my classes').getAttribute('aria-disabled')).toBe('true'); expect(words()).not.toMatch(/example|SIMULATED/); expect(words()).toContain('Groq reads your words'); expect(services.read).not.toHaveBeenCalled();
  });
  it('asks AI once, only after the coach has finished; the check step shows the words beside the classes (V6-R-51, 52)', async () => {
    const { services } = await show('text'); await type(find('Your classes in your own words'), 'Beginners Mon Wed 4 pm'); await wait(3000); expect(services.read).not.toHaveBeenCalled();
    await tap('Set up my classes'); expect(step()).toBe('AI reads'); expect(all().querySelector('[role=status]')!.textContent).toContain('Setting up your classes'); expect(words()).toContain('Reading what you wrote'); await wait(2700);
    expect(services.read).toHaveBeenCalledExactlyOnceWith('a', 'text', 'Beginners Mon Wed 4 pm'); expect(step()).toBe('You check'); expect(words()).toContain('Check your classes'); expect(words()).toContain('What you wrote'); expect(words()).toContain('Beginners Mon Wed 4 pm'); expect(words()).toContain('1 class to check'); expect(words()).toContain('Mon · Wed · 4 PM');
    expect(words()).toContain('2 sessions a week. Note is deleted when you save.');
  });
  it('Change my words brings the words back', async () => { await write('Clay on Friday'); await tap('Change my words'); expect((find('Your classes in your own words') as HTMLTextAreaElement).value).toBe('Clay on Friday'); });
  it('closing with typed words asks first; Escape there means keep writing; leaving drops them', async () => {
    const { on } = await show('text'); await type(find('Your classes in your own words'), 'Clay'); expect(hold).toHaveBeenLastCalledWith(true); await tap('Close'); expect(on.close).not.toHaveBeenCalled(); expect(words()).toContain('Leave without saving your words?');
    await act(async () => { document.dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', bubbles: true })); }); expect(words()).not.toContain('Leave without saving'); expect(on.close).not.toHaveBeenCalled(); await tap('Close'); await tap('Leave'); expect(on.close).toHaveBeenCalledTimes(1);
  });
  it('closes at once when nothing was typed', async () => { const { on } = await show('text'); await tap('Close'); expect(on.close).toHaveBeenCalledTimes(1); });
  it('no class found: says so, and offers the words again, the other ways and Manual with nothing lost', async () => {
    const { on } = await write('see you soon', { read: vi.fn(async () => []) }); expect(all().querySelector('[role=alert]')!.textContent).toContain('We couldn’t find a classMention a day and a time'); expect(step()).toBe('Write');
    await tap('🎙 Voice'); expect(on.way).toHaveBeenCalledWith('voice'); await tap('Close'); expect(on.close).not.toHaveBeenCalled(); /* the typed words are still here */ await tap('Keep writing'); 
  });
  it('Manual closes the sheet for the form', async () => { const { on } = await write('hello', { read: vi.fn(async () => []) }); await tap('✋ Manual'); expect(on.manual).toHaveBeenCalledTimes(1); });
});
describe('Tell us by voice', () => {
  it('records at once, counts, and hands the words over; the recording is dropped when they have arrived (V6-R-55)', async () => {
    const { services } = await show('voice'); expect(words()).toContain('I’m listening'); expect(step()).toBe('Speak'); expect(services.engine!.start).toHaveBeenCalledTimes(1); expect(words()).toContain('Groq writes down what you say');
    await wait(5000); expect(all().querySelector('[role=timer]')!.textContent).toBe('0:05'); await tap('Done speaking'); await wait(2700);
    expect(services.hear).toHaveBeenCalledExactlyOnceWith('a', blob); expect(services.read).toHaveBeenCalledWith('a', 'voice', 'Beginners Monday and Wednesday at 4'); expect(words()).toContain('What you said'); expect(words()).toContain('Recording is deleted when you save.');
  });
  it('stops by itself at 90 seconds', async () => { const { services } = await show('voice'); await wait(89_000); expect(services.engine!.stop).not.toHaveBeenCalled(); await wait(1500); expect(services.engine!.stop).toHaveBeenCalledTimes(1); });
  it('Start again drops what was said and counts from nothing', async () => { const { services } = await show('voice'); await wait(5000); await tap('Start again'); await wait(1); expect(services.engine!.cancel).toHaveBeenCalled(); expect(services.engine!.start).toHaveBeenCalledTimes(2); expect(all().querySelector('[role=timer]')!.textContent).toBe('0:00'); });
  it('a microphone that is off: why, and the other ways, without Try again', async () => {
    const off = engine(); off.start.mockRejectedValue(Object.assign(new Error('no'), { name: 'NotAllowedError' })); const { services } = await show('voice', { engine: off }); expect(words()).toContain('Your microphone is off for this app'); expect(find('Try again')).toBeUndefined(); expect(find('📷 Photo')).toBeTruthy(); expect(find('⌨ Text')).toBeTruthy(); expect(find('✋ Manual')).toBeTruthy(); expect(services.hear).not.toHaveBeenCalled();
  });
  it('a phone without voice says so', async () => { await show('voice', { engine: null }); expect(words()).toContain('Voice isn’t available on this phone'); });
  it('offline or refused: Try again sends the same recording, nothing has to be said twice (V6-R-60)', async () => {
    const hear = vi.fn<SheetServices['hear']>().mockResolvedValueOnce({ problem: 'offline' }).mockResolvedValueOnce({ problem: 'unavailable' }).mockResolvedValue({ words: 'Mon 4 pm Clay' }), { services } = await show('voice', { hear });
    await wait(2000); await tap('Done speaking'); await wait(1); expect(words()).toContain('You’re offline'); await tap('Try again'); await wait(1); expect(words()).toContain('We couldn’t read that just now'); await tap('Try again'); await wait(2700);
    expect(hear).toHaveBeenCalledTimes(3); expect(services.engine!.stop).toHaveBeenCalledTimes(1); expect(words()).toContain('1 class to check');
  });
  it('the day’s limit is said, and there is no Try again', async () => { await show('voice', { hear: vi.fn(async () => ({ problem: 'limit' as const })) }); await tap('Done speaking'); await wait(1); expect(words()).toContain('You’ve reached today’s limit'); expect(find('Try again')).toBeUndefined(); });
  it('closing while it reads: the answer that comes later opens nothing', async () => {
    let answer!: (w: { words: string }) => void; const { services, on } = await show('voice', { hear: vi.fn(() => new Promise<{ words: string }>(done => { answer = done; })) }); await tap('Done speaking'); await tap('Close'); expect(on.close).toHaveBeenCalledTimes(1); expect(services.engine!.cancel).toHaveBeenCalled();
    await act(async () => { root.render(<></>); answer({ words: 'Mon 4 pm Clay' }); }); await wait(3000); expect(services.read).not.toHaveBeenCalled();
  });
});
describe('Show us a photo', () => {
  const shot = async (over: Partial<SheetServices> = {}) => { picker.launchImageLibraryAsync.mockResolvedValue({ canceled: false, assets: [{ uri: 'blob:one' }] }); const r = await show('photo', over); await tap('Choose from my photos'); await wait(1); return r; };
  it('without a camera a photo can still be chosen, looked at, and taken again', async () => {
    await shot(); expect(step()).toBe('Snap'); expect(words()).toContain('Are the days and times clear?'); expect(words()).toContain('Google reads the photo'); await tap('Take it again'); expect(words()).toContain('Fit the whole timetable inside the corners.'); expect(find('Take photo')).toBeTruthy();
  });
  it('is read only after Use this photo, and stands above the classes, small until it is tapped', async () => {
    const { services } = await shot(); expect(services.see).not.toHaveBeenCalled(); await tap('Use this photo'); await wait(2700); expect(services.see).toHaveBeenCalledExactlyOnceWith('a', 'blob:one'); expect(words()).toContain('Your photo'); expect(words()).toContain('Photo is deleted when you save.');
    await tap('See the whole photo'); expect(find('Make the photo smaller').getAttribute('aria-expanded')).toBe('true');
  });
  it('a camera that is off says so, and a photo can still be chosen', async () => {
    vi.stubGlobal('navigator', { onLine: true, mediaDevices: { getUserMedia: vi.fn(async () => { throw Object.assign(new Error('no'), { name: 'NotAllowedError' }); }) } }); await show('photo'); await wait(1); expect(words()).toContain('Your camera is off for this app'); expect(find('Choose from my photos')).toBeTruthy(); expect(find('Try again')).toBeUndefined();
  });
  it('the photo is let go when the sheet closes', async () => { const gone = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined); await shot(); await act(async () => { root.render(<></>); }); expect(gone).toHaveBeenCalledWith('blob:one'); gone.mockRestore(); });
});
describe('You check', () => {
  const messy = [draft({ chk: { name: true, days: true } }), draft({ name: 'Clay', days: ['Mon'], start: '16:30', chk: { time: true } }), draft({ name: 'Dance', days: [], start: null }), draft({ name: 'Yoga', days: ['Sat'], start: '09:12', end: '10:00', place: 'Kothrud' })];
  it('marks what was guessed, what is missing and what is at the same time, and shows the end and the place that were said', async () => {
    await write('x', { read: vi.fn(async () => messy) }, [{ day: 'Sat', start: '09:30', end: '10:30', name: 'Karate' }]); expect(words()).toContain('4 classes to check'); expect(words()).toContain('We guessed the name and days'); expect(words()).toContain('We guessed the time'); expect(words()).toContain('Add days and a time'); expect(words()).toContain('No days yet · No time yet');
    expect(words()).toContain('Same time as Clay on Mon'); expect(words()).toContain('Same time as Karate on Sat'); expect(words()).toContain('Sat · 9:12 – 10 AM · Kothrud');
  });
  it('That’s right ends the marks of that class only', async () => { await write('x', { read: vi.fn(async () => messy) }); await tap('Beginners is right'); expect(words()).not.toContain('We guessed the name and days'); expect(words()).toContain('We guessed the time'); expect(document.activeElement).toBe(find('Edit Beginners')); });
  it('nothing is saved while something is missing: the button opens that class', async () => {
    const { on } = await write('x', { read: vi.fn(async () => messy) }); await tap('Complete 1 class to continue'); expect(on.save).not.toHaveBeenCalled(); expect((find('Class name') as HTMLInputElement).value).toBe('Dance'); expect(words()).toContain('Tap Done to keep your changes'); expect(document.activeElement).toBe(find('Class name'));
    await tap('Tue'); await act(async () => { find('Time, opens the time picker').click(); }); await tap('Done'); expect(words()).toContain('Tue · 4 PM'); expect(document.activeElement).toBe(find('Edit Dance')); await tap('Save my classes');
    expect(on.save).toHaveBeenCalledTimes(1); expect(on.save.mock.calls[0][0].map((s: Sitting) => `${s.day} ${s.start}-${s.end} ${s.name} ${s.place ?? ''}`)).toEqual(['Mon 16:00-17:00 Beginners ', 'Wed 16:00-17:00 Beginners ', 'Mon 16:30-17:30 Clay ', 'Tue 16:00-17:00 Dance ', 'Sat 09:12-10:00 Yoga Kothrud']);
  });
  it('Done ends the marks; Remove takes the class away; a new class starts empty', async () => {
    await write('x', { read: vi.fn(async () => messy.slice(0, 2)) }); await tap('Edit Clay'); await tap('Done'); expect(words()).not.toContain('We guessed the time'); await tap('Edit Clay'); await tap('Remove'); expect(words()).toContain('1 class to check');
    await tap('+ Add a class'); expect((find('Class name') as HTMLInputElement).value).toBe(''); await tap('Done'); expect(words()).toContain('No name yet'); expect(words()).toContain('Add a name, days and a time'); expect(words()).toContain('Complete 1 class to continue');
  });
  it('a new start keeps how long the class was', async () => { const { on } = await write('x', { read: vi.fn(async () => [messy[3]]) }); await tap('Edit Yoga'); await act(async () => { find('Time, opens the time picker').click(); }); await tap('PM'); await tap('Done'); await tap('Save my classes'); expect(on.save.mock.calls[0][0][0]).toMatchObject({ start: '21:12', end: '22:00' }); });
  it('Save works with a mark still open, and a second tap saves nothing more', async () => { const { on } = await write('x', { read: vi.fn(async () => [messy[1]]) }); await tap('Save my classes'); await tap('Save my classes'); expect(on.save).toHaveBeenCalledTimes(1); });
  it('closing asks; Keep checking stays, Leave goes, and with no class left nothing is asked', async () => {
    const { on } = await write(); await tap('Close'); expect(words()).toContain('Leave without saving these classes?'); expect(document.activeElement).toBe(find('Keep checking')); await tap('Keep checking'); expect(on.close).not.toHaveBeenCalled(); await tap('Close'); await tap('Leave'); expect(on.close).toHaveBeenCalledTimes(1);
  });
});
