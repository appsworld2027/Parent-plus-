// @vitest-environment happy-dom
// V6.6-CHG-34 and 35: Check and choose as the coach uses it. Nothing is saved before Save; the picture goes at Save; AI only after the video has played to its end. Fictional names, drawn pictures only.
import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaInsetsContext: R.createContext(null) }; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { shipped } from '../../src/library';
import type { MomentAnswer } from '../../src/contracts/reviewAi';
import type { Around, CheckValues, Taken } from '../../src/v6/record/check/types';
import { startValues } from '../../src/v6/record/check/model';
import type { CaptureData } from '../../src/v6/outbox/capture';
import type { NotesIO } from '../../src/v6/record/check/notes';
import { CheckView, type CheckViewProps } from '../../src/v6/record/check/CheckView';
import { askService } from '../../src/v6/review/quiet';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); document.body.innerHTML = ''; });
const KIDS = ['Aarav', 'Diya', 'Rohan'].map((name, i) => ({ id: `k${i + 1}`, name, shown: name })), ACT = { key: 'lib:drawing:dr-one:0', name: 'Shapes to characters' };
const AROUND: Around = { class: { sessionId: 's1', batchId: 'b1', name: 'Beginners', startsAt: '2026-12-21T10:30:00Z', reviewed: false }, kids: KIDS, activities: [ACT, { key: 'own:beam walk', name: 'Beam walk' }], skills: ['Colour use', 'Confidence'], pack: 'drawing', fromReview: false };
const film = new Blob(['video'], { type: 'video/webm' }), sound = new Blob(['sound'], { type: 'audio/wav' });
const taken = (mode: Taken['mode'], more: Partial<Taken> = {}): Taken => ({ id: 'c1', mode, blob: mode === 'text' ? null : film, uri: mode === 'photo' || mode === 'video' ? 'blob:v' : null, sound: mode === 'photo' || mode === 'text' ? null : sound, seconds: mode === 'photo' || mode === 'text' ? null : 12, fromFile: false, ...more });
const ANSWER: MomentAnswer = { title: 'A drawing moment', story: [{ at: 2, text: 'The easel is set up.' }], points: [{ text: 'Three shapes were joined', source: 'ai_saw', at: 6, quote: '', student: null, skills: [], safety: null }], ideas: [{ text: 'Use the same setup', point: 0 }] };
const services = (more: Partial<NotesIO> = {}): NotesIO => ({ stills: vi.fn(async () => [{ at: 2, blob: film }]), words: vi.fn(async () => ({ text: 'Now add the ground', parts: [] })), notes: vi.fn(async () => ANSWER), ...more });
type Given = Partial<CheckViewProps> & { start?: Partial<CheckValues> };
let last: CheckValues;
async function show(t: Taken, { start, around = AROUND, ...more }: Given = {}) {
  const props = { save: vi.fn(async (_: CaptureData, __: Blob | null) => ({ how: 'saved' as const, state: 'waiting' as const })), notes: services(), onForget: vi.fn(), onDiscard: vi.fn(), onAgain: vi.fn(), onChangeWay: vi.fn(), onClose: vi.fn(), onReview: vi.fn(), onDone: vi.fn(), onSee: vi.fn(), agreement: () => 'yes' as const, aiAgreed: () => true, everyone: KIDS, academy: 'a1', timezone: 'Asia/Kolkata', course: { subject: 'Drawing', theme: 'Shapes', coach: 'Ananya' }, ...more };
  function Host() { const [v, set] = useState<CheckValues>(() => ({ ...startValues(t, around!, {}), ...start })); last = v; return <CheckView taken={t} around={around} values={v} onValues={set} {...props} />; }
  await act(async () => { root.render(<Host />); }); return { ...props, calls: () => (props.save as ReturnType<typeof vi.fn<CheckViewProps['save']>>).mock.calls };
}
const all = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)], said = () => document.body.textContent ?? '';
const same = (e: HTMLElement, name: string) => { const n = e.getAttribute('aria-label') ?? e.textContent ?? ''; return n === name || (e.getAttribute('role') === 'switch' && n.startsWith(name)); };
const button = (name: string) => { const b = all('button,[role=button],[role=switch],[role=checkbox]').find(e => same(e, name)); if (!b) throw new Error(`No button "${name}" in: ${said()}`); return b; };
const has = (name: string) => all('button,[role=button],[role=switch],[role=checkbox]').some(e => (e.getAttribute('aria-label') ?? e.textContent) === name);
const tap = (name: string) => act(async () => { button(name).click(); });
const off = (name: string) => button(name).getAttribute('aria-disabled') === 'true' || button(name).hasAttribute('disabled');
const field = (label: string) => all('textarea,input').find(e => e.getAttribute('aria-label') === label) as HTMLTextAreaElement;
const type = (label: string, value: string) => act(async () => { const f = field(label), own = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(f), 'value')!; own.set!.call(f, value); f.dispatchEvent(new Event('input', { bubbles: true })); });
const end = () => act(async () => { document.querySelector('video')!.dispatchEvent(new Event('ended')); });

describe('nothing is saved before Save, and Save says what is missing', () => {
  it('a photo: who, then words, then Save; one tap saves once and the photo is let go after it', async () => {
    let done!: (v: { how: 'saved'; state: 'waiting' }) => void; const p = await show(taken('photo'), { save: vi.fn((_: CaptureData, __: Blob | null) => new Promise<{ how: 'saved'; state: 'waiting' }>(ok => { done = ok; })) });
    expect(off('Say who can be seen')).toBe(true); await tap('No child'); expect(has('Add a few words first')).toBe(true); await type('What happened?', 'The circle worked'); expect(p.save).not.toHaveBeenCalled(); expect(p.onForget).not.toHaveBeenCalled();
    await tap('Save'); await act(async () => { all('[role=button],button').find(b => /Saving/.test(b.textContent ?? ''))?.click(); }); expect(p.save).toHaveBeenCalledTimes(1); expect(p.onForget).not.toHaveBeenCalled(); await act(async () => { done({ how: 'saved', state: 'waiting' }); });
    expect(p.onForget).toHaveBeenCalledTimes(1); expect(document.querySelector('[data-testid=v6-film]')).toBeNull(); expect(said()).toContain('Photo deleted'); expect(said()).toContain('Also waiting in the Mon, 21 Dec review'); await tap('Done'); expect(p.onDone).toHaveBeenCalledWith('c1');
  });
  it('"Add a few words first" is a button that brings the empty box: into sight, with the cursor in it, and it says so to a screen reader; nothing is saved by it', async () => {
    const looked = vi.fn(), was = Element.prototype.scrollIntoView; Element.prototype.scrollIntoView = looked; try {
      const p = await show(taken('photo'), { start: { none: true } }); expect(off('Add a few words first')).toBe(false); await tap('Add a few words first'); expect(document.activeElement).toBe(field('What happened?')); expect(looked.mock.contexts).toContain(field('What happened?')); expect(p.save).not.toHaveBeenCalled();
      await type('What happened?', 'x'); expect(off('Save')).toBe(false); } finally { Element.prototype.scrollIntoView = was; }
  });
  it('Save waits for the server’s word on the class, and says so only when nothing else is missing', async () => { const p = await show(taken('photo'), { settling: true, start: { none: true } }); expect(has('Add a few words first')).toBe(true); await type('What happened?', 'x'); expect(off('Finding your class…')).toBe(true); await tap('Finding your class…'); expect(p.save).not.toHaveBeenCalled(); });
  it('a parent’s answer on its way: no warning, no AI, no Save', async () => { await show(taken('photo'), { agreement: () => 'asking', start: { who: ['k1'], words: 'x' } }); expect(document.querySelector('[role=alert]')).toBeNull(); expect(off('Finding your class…')).toBe(true); });
  it('refused or failed: everything stays, with the reason, and Save works again', async () => {
    const save = vi.fn<CheckViewProps['save']>(async () => ({ problem: 'check.not-saved' as const })), p = await show(taken('photo'), { save, start: { none: true, words: 'x' } }); await tap('Save'); expect(said()).toContain('Not saved. Everything is still here.'); expect(p.onForget).not.toHaveBeenCalled(); expect(field('What happened?').value).toBe('x'); expect(document.querySelector('[data-testid=v6-film]')).not.toBeNull(); expect(off('Save')).toBe(false);
  });
  it('while it saves nothing else can be touched, not even Close: the words that go are the words on the screen', async () => {
    let end!: (v: { problem: 'check.not-saved' }) => void; const p = await show(taken('photo'), { save: vi.fn(() => new Promise<{ problem: 'check.not-saved' }>(ok => { end = ok; })), start: { none: true, words: 'x' } }); await tap('Save');
    for (const name of ['Close', 'Discard', 'Take again', 'No child', 'Others']) await tap(name); await type('What happened?', 'changed'); await act(async () => { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); });
    for (const f of [p.onClose, p.onDiscard, p.onAgain, p.onForget]) expect(f).not.toHaveBeenCalled(); expect(last).toMatchObject({ none: true, words: 'x', purpose: 'class' }); expect(field('What happened?').closest('[inert]')).not.toBeNull();
    await act(async () => { end({ problem: 'check.not-saved' }); }); expect(field('What happened?').closest('[inert]')).toBeNull(); await type('What happened?', 'changed'); expect(last.words).toBe('changed'); await tap('Close'); expect(p.onClose).toHaveBeenCalledTimes(1);
  });
  it('the way back from the words of a voice recording is off too while it saves', async () => { const p = await show(taken('audio'), { save: vi.fn(() => new Promise<never>(() => undefined)), start: { words: 'x', agreed: true, purpose: 'class' } }); await tap('Save'); await tap('Record again'); expect(p.onChangeWay).not.toHaveBeenCalled(); });
  it('without a connection it says no more than is true: not saved yet, and where it will go (15104)', async () => {
    await show(taken('photo'), { save: vi.fn(async () => ({ how: 'kept' as const })), start: { purpose: 'student', who: ['k1'], words: 'x' } }); await tap('Save'); expect(document.querySelector('[role=heading]')!.textContent).toBe('Not saved yet'); expect(said()).toContain('For Aarav’s page'); expect(said()).toMatch(/keep this page open|on this phone|tried again/i);
    expect(said()).not.toMatch(/✓|are saved|were saved|On Aarav|Waits there/); await tap('Done');
  });
  it('what is still missing is said aloud when it changes (15106)', async () => { await show(taken('photo'), { start: { none: true } }); const live = () => [...document.querySelectorAll('[aria-live=polite]')].find(e => e.textContent === 'Add a few words first' || e.textContent === 'Save'); expect(live()!.textContent).toBe('Add a few words first'); const at = live(); await type('What happened?', 'x'); expect(live()).toBe(at); expect(live()!.textContent).toBe('Save'); });
});
describe('a child whose parent has not agreed', () => {
  it('cannot be saved with a photo; "Keep only my words" lets the photo go and the coach writes', async () => {
    const p = await show(taken('photo'), { agreement: id => (id === 'k2' ? 'no' : 'yes'), start: { purpose: 'student', words: 'Drew alone' } }); await tap('Diya'); expect(document.querySelector('[role=alert]')!.textContent).toContain('Diya’s parent hasn’t agreed to photos or videos'); expect(off('Discard it, or keep only your words')).toBe(true);
    await tap('Keep only my words'); expect(p.onForget).toHaveBeenCalledTimes(1); expect(document.querySelector('[data-testid=v6-film]')).toBeNull(); expect(said()).not.toContain('hasn’t agreed'); await tap('Save'); const [d] = p.calls()[0]; expect(d.capture).toMatchObject({ mode: 'text', students: ['k2'], words: 'Drew alone', has_sound: false });
  });
  it('the server says no at Save: that child counts as not agreed, and what the message advises can be done', async () => {
    const save = vi.fn<CheckViewProps['save']>().mockResolvedValueOnce({ problem: 'check.not-saved-agreement', who: 'k1' } as never).mockResolvedValue({ how: 'saved', state: 'waiting' }), p = await show(taken('photo'), { save, start: { who: ['k1'], words: 'Mine' } }); await tap('Save');
    expect(document.querySelector('[role=alert]')!.textContent).toContain('Aarav’s parent hasn’t agreed to photos or videos'); expect(off('Discard it, or keep only your words')).toBe(true); await tap('Keep only my words'); await tap('Save'); expect(p.calls()[1][0].capture).toMatchObject({ mode: 'text', words: 'Mine', students: ['k1'] });
  });
  it('the server does not name the child: none of those chosen is taken for a yes', async () => { await show(taken('photo'), { save: vi.fn(async () => ({ problem: 'check.not-saved-agreement' as const })), start: { who: ['k1', 'k2'], words: 'x' } }); await tap('Save'); expect(said()).toContain('can’t check right now'); expect(has('Keep only my words')).toBe(true); });
  it('"Keep only my words" leaves out what AI wrote about the picture: words, title and points', async () => {
    let no = false; const p = await show(taken('video'), { agreement: () => (no ? 'no' : 'yes'), start: { who: ['k1'], words: 'Mine', agreed: true } }); await end(); await tap('✨ Fill in the notes'); expect(field('What happened?').value).toContain('The easel is set up'); no = true; await tap('Diya'); await tap('Keep only my words');
    expect(field('What happened?').value).toBe('Mine'); expect(said()).not.toContain('Three shapes were joined'); await tap('Save'); const [d] = p.calls()[0]; expect(d.capture).toMatchObject({ mode: 'text', words: 'Mine', points: [], with_ai: false }); expect(d.capture.title).not.toBe('A drawing moment'); expect(JSON.stringify(d)).not.toMatch(/easel|ai_saw/);
  });
  it('a student without a class: Saved says In Recordings, for nothing goes to the child’s page', async () => {
    await show(taken('text'), { around: { ...AROUND, class: null }, start: { purpose: 'student', who: ['k1'], words: 'x' } }); await tap('Save'); expect(said()).not.toContain('Aarav’s page'); expect(said()).toContain('In Recordings');
  });
  it('an answer that could not be read is not taken for a yes, and does not say no for the parent', async () => { await show(taken('video'), { agreement: () => 'unknown', start: { who: ['k1'], words: 'x' } }); expect(said()).toContain('can’t check right now'); expect(off('Discard it, or keep only your words')).toBe(true); expect(has('✨ Fill in the notes')).toBe(false); });
});
describe('a video', () => {
  it('Fill in the notes is there only after it has played to its end, with what is sent beside it', async () => {
    const p = await show(taken('video'), { start: { none: true } }); expect(has('✨ Fill in the notes')).toBe(false); expect(said()).not.toContain('Fill in the notes'); await end(); expect(has('✨ Fill in the notes')).toBe(true); expect(said()).toMatch(/still pictures, the sound and your words are sent .* used once and not kept/); expect(p.notes!.stills).not.toHaveBeenCalled();
  });
  it('the notes come to be checked: words, points, ideas not added; the sentence said is shown and not saved', async () => {
    const p = await show(taken('video'), { start: { none: true, agreed: true } }); await end(); await tap('✨ Fill in the notes'); expect(said()).toContain('Notes filled in'); expect(field('What was said').value).toBe('Now add the ground'); expect(field('What happened?').value).toBe('0:02 The easel is set up.'); expect(said()).toContain('▶ AI saw · 0:06'); expect(button('Keep: Three shapes were joined').getAttribute('aria-checked')).toBe('true'); expect(said()).toContain('AI idea for next class');
    await tap('Save'); const [d, s] = p.calls()[0]; expect(d.lines.map(l => l.source)).toEqual(['ai_saw']); expect(JSON.stringify(d)).not.toContain('add the ground'); expect(s).toBe(sound); expect(d.capture.has_sound).toBe(true); expect(said()).toContain('Video deleted, sound kept'); expect(said()).toContain('Written with AI, checked by you. 1 key point');
  });
  it('an idea is added by the coach’s tap; a point can be left out, changed, and its time shown', async () => {
    const p = await show(taken('video'), { start: { none: true, agreed: true } }); await end(); await tap('✨ Fill in the notes'); await tap('Add: Use the same setup'); await tap('Keep: Three shapes were joined'); expect(button('Keep: Three shapes were joined').getAttribute('aria-checked')).toBe('false'); await tap('Keep: Three shapes were joined');
    await tap('Edit: Three shapes were joined'); expect(off('Tap Done to keep your change')).toBe(true); await type('Edit this point', 'Four shapes'); await tap('Done'); expect(said()).toContain('You edited'); await tap('Save'); expect(p.calls()[0][0].lines.map(l => [l.section, l.body, l.edited])).toEqual([['class', 'Four shapes', true], ['next', 'Use the same setup', false]]);
  });
  it('a key point is taken away, its skill mark changes, its second is shown; No thanks takes an idea away; counting in progress is the coach’s switch', async () => {
    const child: MomentAnswer = { ...ANSWER, points: [{ ...ANSWER.points[0], student: 'k1', skills: [{ skill: 'Colour use', value: 'up' }] }, { ...ANSWER.points[0], text: 'The table was wet', at: 8 }] }, p = await show(taken('video'), { start: { who: ['k1'], agreed: true }, notes: services({ notes: vi.fn(async () => child) }) }); await end(); await tap('✨ Fill in the notes');
    await tap('No thanks: Use the same setup'); expect(said()).not.toContain('Use the same setup'); await tap('Edit: The table was wet'); await tap('Remove'); expect(said()).not.toContain('The table was wet');
    const v = document.querySelector('video')!; await tap('AI saw this at 0:06. Show that moment'); expect(v.currentTime).toBe(6);
    await tap('Colour use, going well. Tap to change'); expect(has('Colour use, needs practice. Tap to change')).toBe(true); expect(button('Link to Aarav’s progress').getAttribute('aria-checked')).toBe('false'); await tap('Link to Aarav’s progress'); expect(button('Link to Aarav’s progress').getAttribute('aria-checked')).toBe('true');
    await tap('Save'); const [d] = p.calls()[0]; expect(d.lines.map(l => l.body)).toEqual(['Three shapes were joined']); expect(d.skills).toEqual([expect.objectContaining({ skill: 'Colour use', value: 'work' })]);
  });
  it('a point on a child that is a guess says so with the words; one tap makes it nobody’s', async () => {
    const heard: MomentAnswer = { ...ANSWER, points: [{ ...ANSWER.points[0], text: 'Drew the ground', source: 'ai_heard', at: null, quote: 'Arav drew the ground', student: 'k1', guess: true, skills: [{ skill: 'Colour use', value: 'up' }] }], ideas: [] }, p = await show(taken('video'), { start: { who: ['k1'], agreed: true, said: 'Arav drew the ground' }, notes: services({ notes: vi.fn(async () => heard) }) }); await end(); await tap('✨ Fill in the notes');
    expect(said()).toContain('You said “Arav drew the ground”. We took it as Aarav.'); await tap('Not Aarav'); expect(said()).not.toContain('We took it as'); expect(has('Link to Aarav’s progress')).toBe(false); await tap('Save'); expect(p.calls()[0][0].lines.map(l => [l.student, l.body])).toEqual([[null, 'Drew the ground']]);
  });
  it('Save goes first to a point on a guessed child that never was in sight; a double tap saves nothing', async () => {
    const heard: MomentAnswer = { ...ANSWER, points: [{ ...ANSWER.points[0], text: 'Drew the ground', source: 'ai_heard', at: null, quote: 'Arav drew the ground', student: 'k1', guess: true, skills: [] }], ideas: [] }, p = await show(taken('video'), { start: { who: ['k1'], agreed: true, said: 'Arav drew the ground' }, notes: services({ notes: vi.fn(async () => heard) }) }); await end(); await tap('✨ Fill in the notes');
    await tap('Save'); await tap('Save'); expect(p.calls()).toHaveLength(0); expect(document.activeElement?.getAttribute('aria-label')).toBe('Edit: Drew the ground'); await act(async () => { await new Promise(r => setTimeout(r, 750)); }); await tap('Save'); expect(p.calls()[0][0].lines.map(l => [l.student, l.body])).toEqual([['k1', 'Drew the ground']]);
  });
  it('AI off, full, slow or refused: the video and the coach’s own words stay, and Save works', async () => {
    for (const [code, title] of [['OFF', 'AI isn’t available right now'], ['LIMIT', 'AI is busy or your limit is reached'], ['BUSY', 'AI is busy or your limit is reached'], ['PROVIDER', 'The notes didn’t come through']] as const) {
      const p = await show(taken('video'), { start: { none: true, words: 'Mine', agreed: true }, notes: services({ notes: async () => { throw Object.assign(new Error('no'), { code }); } }) }); await end(); await tap('✨ Fill in the notes'); expect(said(), code).toContain(title); expect(document.querySelector('[data-testid=v6-film]'), code).not.toBeNull(); expect(field('What happened?').value).toBe('Mine'); expect(off('Save')).toBe(false); expect(p.onForget).not.toHaveBeenCalled(); await act(async () => { root.render(null); });
    }
  });
  it('an answer of another shape is no answer: the coach goes on by hand (15103)', async () => {
    for (const wrong of [{ story: 'abc', points: 5 }, { ...ANSWER, story: [null] }, { ...ANSWER, points: [null] }, { ...ANSWER, ideas: [null] }, { ...ANSWER, points: [{ ...ANSWER.points[0], skills: [null] }] }, 'text', null]) {
      await show(taken('video'), { start: { none: true, words: 'Mine', agreed: true }, notes: services({ notes: vi.fn(async () => wrong as never) }) }); await end(); await tap('✨ Fill in the notes'); expect(said()).toContain('The notes didn’t come through'); expect(field('What happened?').value).toBe('Mine'); expect(off('Save')).toBe(false); act(() => root.unmount()); root = createRoot(host);
    }
  });
  it('while AI writes Save waits; Stop ends it and a late answer changes nothing', async () => {
    let late!: (a: MomentAnswer) => void; await show(taken('video'), { start: { none: true, words: 'Mine' }, notes: services({ notes: () => new Promise(ok => { late = ok; }) }) }); await end(); await tap('✨ Fill in the notes'); expect(said()).toContain('Writing the notes'); expect(off('AI is still writing')).toBe(true); await tap('Stop'); expect(said()).not.toContain('Writing the notes'); await act(async () => { late(ANSWER); }); expect(last.points).toEqual([]); expect(field('What happened?').value).toBe('Mine');
  });
  it('no way to the service twice, then the coach fills in again: it is really asked (QA-DEF-15046)', async () => {
    const blocked = async () => ({ data: null, error: { context: new TypeError('Failed to fetch') } }), there = vi.fn(async () => ({ data: 'answer', error: null })), busy = async () => { throw Object.assign(new Error('no'), { code: 'BUSY' }); };
    await show(taken('video'), { start: { none: true, words: 'Mine', agreed: true }, notes: services({ notes: busy }) }); await end(); await tap('✨ Fill in the notes'); for (const _ of [1, 2]) await askService('moment-notes', blocked).catch(() => undefined);
    await expect(askService('moment-notes', there)).rejects.toThrow(); expect(there).not.toHaveBeenCalled(); await tap('✨ Fill in the notes'); expect(await askService('moment-notes', there)).toBe('answer');
  });
  it('a parent’s no to AI: nothing is sent', async () => { const p = await show(taken('video'), { start: { who: ['k2'], words: 'x' }, aiAgreed: () => false }); await end(); await tap('✨ Fill in the notes'); expect(said()).toContain('Diya’s parent hasn’t agreed to AI notes'); expect(p.notes!.stills).not.toHaveBeenCalled(); });
  it('no way to save the video: no controls, download, full screen, casting or picture-in-picture', async () => { await show(taken('video')); const v = document.querySelector('video')!; expect(v.hasAttribute('controls')).toBe(false); expect(v.getAttribute('controlslist')).toBe('nodownload nofullscreen noremoteplayback'); expect(v.hasAttribute('disablepictureinpicture')).toBe(true); expect(all('a[download]')).toEqual([]); expect(said()).not.toMatch(/download/i); });
  it('Discard and Record again are the capture step’s', async () => { const p = await show(taken('video')); await tap('Discard'); expect(p.onDiscard).toHaveBeenCalledTimes(1); await tap('Record again'); expect(p.onAgain).toHaveBeenCalledTimes(1); expect(p.save).not.toHaveBeenCalled(); });
});
describe('a voice recording', () => {
  it('of a class without a review goes on to the review with its sound, and nothing is saved here', async () => { const p = await show(taken('audio')); expect(button('Make it a class review').getAttribute('aria-checked')).toBe('true'); await tap('Prepare my review'); expect(p.onReview).toHaveBeenCalledWith({ class: { sessionId: 's1', batchId: 'b1' }, start: 'prepare', words: '', sounds: [{ id: 'c1', sound, seconds: 12, fromFile: false }] }); expect(p.save).not.toHaveBeenCalled(); });
  it('kept as it is: words, or the original after the agreement is confirmed', async () => { const p = await show(taken('audio')); await tap('Make it a class review'); expect(off('Add a few words, or keep the original')).toBe(true); await tap('Keep the original'); expect(off('Confirm the agreement above')).toBe(true); await tap(shipped('check.agreed')); await tap('Save'); expect(p.calls()[0][0].capture).toMatchObject({ mode: 'audio', has_sound: true }); expect(said()).toContain('Original kept'); });
});
it('the capture step hears at once that it is saved, before the page Saved is closed; not when it was refused', async () => { const onSaved = vi.fn(), start = { none: true, words: 'x' }; await show(taken('photo'), { onSaved, start, save: vi.fn(async () => ({ problem: 'check.not-saved' as const })) }); await tap('Save'); expect(onSaved).not.toHaveBeenCalled(); await act(async () => { root.render(null); }); await show(taken('photo'), { onSaved, start, save: vi.fn(async () => ({ how: 'kept' as const })) }); await tap('Save'); expect(onSaved).toHaveBeenCalledTimes(1); });
it('"Use as my notes" takes the words over, and they are saved as said', async () => { const p = await show(taken('video'), { start: { none: true, said: 'Now add the ground', agreed: true } }); await tap('Use as my notes'); expect(field('What happened?').value).toBe('Now add the ground'); await tap('Save'); expect(p.calls()[0][0].lines.map(l => l.source)).toEqual(['said']); });
it('Saved says that the shared picture stays only when it was shared', async () => {
  const share = { Box: () => null, missing: () => null, send: async () => undefined, Line: () => null, to: () => 'Aarav’s parent' }, start = { none: true, words: 'x', share: {} };
  await show(taken('photo'), { share, start }); await tap('Save and share the picture'); expect(said()).toContain('Photo deleted'); expect(said()).toContain('Only the notes were saved.'); expect(said()).not.toContain('the shared picture stay'); act(() => root.unmount()); root = createRoot(host);
  await show(taken('photo'), { share, start, pictureShared: 'shared' } as Given); await tap('Save and share the picture'); expect(said()).toContain('Your notes and the shared picture stay');
});
it('nobody knows whether the picture went: Saved does not say that only the notes were saved', async () => { const share = { Box: () => null, missing: () => null, send: async () => undefined, Line: () => null, to: () => 'x' }; await show(taken('photo'), { share, start: { none: true, words: 'x', share: {} }, pictureShared: 'unknown' } as Given); await tap('Save and share the picture'); expect(said()).toContain('Your notes stay.'); expect(said()).not.toMatch(/Only the notes|shared picture stay/); });
it('the page follows the words that wait: saved when they have gone, and the reason when the server says no', async () => {
  let tell!: (l: unknown) => void; const start: Partial<CheckValues> = { purpose: 'student', who: ['k1'], words: 'x' }, save = vi.fn(async () => ({ how: 'kept' as const }));
  function Host() { const [v, set] = useState<CheckValues>(() => ({ ...startValues(taken('text'), AROUND, {}), ...start })), [later, setLater] = useState<unknown>(null); tell = setLater; const no = () => undefined; return <CheckView taken={taken('text')} around={AROUND} values={v} onValues={set} later={later as never} save={save} notes={null} onForget={no} onDiscard={no} onAgain={no} onChangeWay={no} onClose={no} onReview={no} onDone={no} onSee={no} agreement={() => 'yes'} aiAgreed={() => true} everyone={KIDS} academy="a1" timezone="Asia/Kolkata" course={{ subject: '', theme: '', coach: '' }} />; }
  await act(async () => { root.render(<Host />); }); await tap('Save'); expect(said()).toContain('Not saved yet'); await act(async () => { tell({ how: 'refused', hint: 'child' }); }); expect(said()).toContain('a child you chose was not in this class'); expect(said()).not.toMatch(/As soon as|tried again/);
  await act(async () => { tell({ how: 'saved', state: 'waiting' }); }); expect(document.querySelector('[role=heading]')!.textContent).toBe('Saved'); expect(said()).toContain('On Aarav’s page');
});
it('the share that was sent is the one Saved speaks of, also when the box lets go of it meanwhile; and nothing closes while it goes', async () => {
  let change!: (s: unknown) => void, gone!: () => void; const send = vi.fn((_: string, __: unknown) => new Promise<void>(ok => { gone = ok; })), Line = ({ share: s }: { share: unknown }) => <>{`LINE ${(s as { n: number }).n}`}</>;
  const share = { Box: ({ onChange }: { onChange: (s: unknown) => void }) => { change = onChange; return null; }, missing: () => null, send, Line, to: () => 'Aarav’s parent' }, p = await show(taken('photo'), { share, start: { none: true, words: 'x', share: { n: 1 } } });
  await tap('Save and share the picture'); expect(send).toHaveBeenCalledTimes(1); await act(async () => { change(null); }); await tap('Close'); expect(p.onClose).not.toHaveBeenCalled(); await act(async () => { gone(); }); expect(send.mock.calls[0][1]).toEqual({ n: 1 }); expect(said()).toContain('LINE 1');
});
it('when nothing is known of the class it says so, and what can be done', async () => { await show(taken('text'), { around: { ...AROUND, class: null, kids: [], activities: [], skills: [], unread: true }, start: { purpose: 'keep' } }); expect(said()).toContain('Your class can’t be read without a connection. You can keep this without it.'); });
it('says why a recording ended by itself', async () => { vi.useFakeTimers(); try { await show(taken('audio'), { notice: 'A call ended the recording' }); expect(said()).toContain('A call ended the recording'); await act(async () => { vi.advanceTimersByTime(6500); }); expect(said()).not.toContain('A call ended the recording'); } finally { vi.useRealTimers(); } });
it('a lost original: the words are there and can be saved', async () => { const p = await show(taken('video', { blob: null, uri: null, sound: null, lost: true }), { start: { words: 'Still here' } }); expect(said()).toContain('The original was lost when the page closed.'); await tap('Save'); expect(p.calls()[0][0].capture.mode).toBe('text'); });
it('skills of one child: going well, needs practice, off, said aloud', async () => { await show(taken('text'), { start: { purpose: 'student' } }); await tap('Aarav'); expect(said()).toContain('What did Aarav show? (optional)'); await tap('Confidence: not noted. Tap to change'); await tap('Confidence: going well. Tap to change'); expect(last.skills).toEqual([{ skill: 'Confidence', value: 'work' }]); expect(off('Save')).toBe(false); });
