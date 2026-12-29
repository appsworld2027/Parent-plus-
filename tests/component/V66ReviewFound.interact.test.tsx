// @vitest-environment happy-dom
// What a fresh reader broke before the class review was handed in (P356, 28 Dec 2026); each stood red first. V6.6-CHG-36: the class review as a coach does it. Nothing is sent before "Prepare my review", nothing saved before Save; it works by taps only and without any service. Invented children.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const box = vi.hoisted(() => ({ words: [] as unknown[], sort: [] as unknown[], saves: [] as any[], fail: [] as unknown[], back: null as unknown, online: true, engine: null as unknown, rows: [] as any[], wait: null as null | Promise<void>, go: [] as unknown[], captures: [] as any[], noRow: false, unread: false, phone: { rows: new Map<string, any>(), full: false }, role: 'owner' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a1', role: box.role } }) }));
vi.mock('../../src/v6/shell/context', () => ({ useShell: () => ({ go: (...a: unknown[]) => box.go.push(a), record: () => undefined, review: () => undefined }) }));
vi.mock('../../src/v6/record/store/here', async () => { const r = { ...await import('../../src/v6/record/store/store'), ...await import('../../src/v6/record/store/memory') }; return { onThisPhone: r.phoneStore((() => { const shelf = r.memoryShelf(); shelf.all = box.phone.rows; // the browser's store is a shelf in memory; `rows` is what a test looks at
  return { ...shelf, rows: async () => [...box.phone.rows.values()], change: async (work: Parameters<typeof shelf.change>[0]) => { const c = work([...box.phone.rows.values()]); if (box.phone.full && c.put?.length) throw new Error('full'); c.drop?.forEach(k => box.phone.rows.delete(k)); c.put?.forEach(x => box.phone.rows.set(x.key, x)); await shelf.change(() => ({ sounds: c.sounds, dropSounds: c.dropSounds })); } }; })()) }; });
vi.mock('../../src/voice/Recorder', () => ({ createWebEngine: () => box.engine }));
vi.mock('../../src/v6/review/services', () => ({ reviewServices: { online: () => box.online, words: async (...a: unknown[]) => { box.words.push(a); return { text: 'Rehan was brave.', parts: [{ at: 1, text: 'Rehan was brave.' }] }; }, sort: async (r: unknown) => { box.sort.push(r); throw Object.assign(new Error('x'), { code: 'OFF' }); } } }));
vi.mock('../../src/v6/outbox', () => ({ keepReview: async (d: unknown) => { box.saves.push(d); if (box.wait) await box.wait; const e = box.fail.shift(); if (e) throw e; return 'saved'; }, queuedReview: async () => box.back, dropReview: async () => undefined, queuedReviews: async () => [], useKept: () => '', KEPT: () => 'outbox.kept', useOutbox: () => ({ refused: [] }), keepCapture: async (d: unknown) => { box.captures.push(d); if (box.noRow) throw new Error('x'); return { how: 'saved', state: 'alone' }; } }));
vi.mock('../../src/v6/memory/service', async real => ({ ...(await real<object>()), loadClasses: async () => box.rows }));
vi.mock('../../src/v6/review/useReview', () => {
  const kids = [{ id: 'mira1', name: 'Mira Shah' }, { id: 'mira2', name: 'Mira Iyer' }, { id: 'rehan', name: 'Rehan Khan' }], world = { about: { session: 's1', batch: 'b1', name: 'Saplings', startsAt: '2026-12-21T10:30:00Z', endsAt: '2026-12-21T11:30:00Z' }, facts: { children: kids, everyone: [], activities: [{ key: 'own:beam walk', name: 'Beam walk' }], done: [], skills: ['balance'], pack: 'gymnastics', topic: 'Balancing', course: 'gymnastics', month: 1, week: 1, lesson: 'Balancing' }, ready: true, failed: false, again: () => undefined, timeZone: 'Asia/Kolkata', academy: 'a1', owner: 'u1', away: new Set<string>() };
  return { useReview: () => ({ ...world, memory: { days: box.unread ? null : [], rows: box.rows, children: kids, failed: box.unread, again: () => undefined } }) };
});
import { LookPreview } from '../../src/ui/v6/look';
import { drafts } from '../../src/v6/review/drafts';
import { ReviewSheet } from '../../src/v6/review/ReviewSheet';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLElement, root: Root, closed = 0;
const settle = () => act(async () => { for (let i = 0; i < 12; i++) await new Promise(r => setTimeout(r, 0)); });
const open = async (ask: object = {}) => { await act(async () => { root.render(<LookPreview><ReviewSheet ask={ask} onClose={() => { closed++; root.render(<LookPreview><React.Fragment /></LookPreview>); }} /></LookPreview>); }); await settle(); };
const all = () => [...document.querySelectorAll<HTMLElement>('[role=button],button,[role=checkbox]')], named = (n: string) => all().filter(b => (b.getAttribute('aria-label') ?? b.textContent) === n);
const press = async (n: string, at = 0) => { const b = named(n)[at]; if (!b) throw new Error(`no "${n}" in: ${all().map(x => x.getAttribute('aria-label') ?? x.textContent).join(' | ')}`); await act(async () => { b.click(); }); await settle(); };
const type = async (text: string) => { const f = document.querySelector('textarea')!; await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(f, text); f.dispatchEvent(new Event('input', { bubbles: true })); }); };
const text = () => document.body.textContent ?? '';
beforeEach(() => { Object.assign(box, { words: [], sort: [], saves: [], fail: [], back: null, online: true, engine: null, rows: [], wait: null, go: [], captures: [], noRow: false, unread: false, role: 'owner' }); box.phone.rows.clear(); box.phone.full = false; closed = 0; drafts.forget(); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); });

const mic = () => ({ start: async () => undefined, stop: async () => ({ blob: new Blob(['s'], { type: 'audio/webm' }), seconds: 1, mime: 'audio/webm' }), cancel: () => undefined, pause: () => undefined, resume: () => undefined, seconds: () => 1, soFar: async () => null });
const wait = (ms: number) => act(async () => { await new Promise(r => setTimeout(r, ms)); });
const kinds = () => [...box.phone.rows.values()].map((r: any) => r.kind);

const err = (hint: string, code = '40001') => Object.assign(new Error('x'), { code, hint });
const blockedMic = () => ({ ...mic(), start: async () => { throw new Error('busy'); } });
const row = (o: object = {}) => ({ session_id: 's1', mine: true, review: null, notes: [], reflections: [], done: [], ...o });
const note = (o: object) => ({ id: 'w1', section: 'class', student: null, body: 'The ladder was slippery', quote: 'The ladder was slippery', at_seconds: null, source: 'moment', edited: false, activity_key: null, activity_name: null, worked: null, skills: [], safety: null, capture: 'c1', created_at: '2026-12-21T10:40:00Z', ...o });
it('A1 add more, microphone busy, "try microphone": the first recording stays', async () => {
  box.engine = mic(); await open(); await press('Start recording'); await press('Stop and listen'); box.engine = blockedMic(); await press('Add more'); expect(text()).toContain('We can’t use the microphone here');
  box.engine = mic(); const b = all().map(x => x.textContent); const tryIt = b.find(x => /microphone/i.test(x ?? '') )!; await press(tryIt); await press('Stop and listen'); expect(text()).toContain('0:02 recorded');
});
it('A2 double tap on Stop: listen back', async () => {
  let give = () => {}; box.engine = { ...mic(), stop: () => new Promise(r => { give = () => r({ blob: new Blob(['s'], { type: 'audio/webm' }), seconds: 1, mime: 'audio/webm' }); }) };
  await open(); await press('Start recording'); const b = named('Stop and listen')[0]; await act(async () => { b.click(); b.click(); }); give(); await settle(); expect(text()).toContain('0:01 recorded');
});
it('A3 sound handed over by Record, while an unfinished review is there: not lost', async () => {
  await open({ start: 'taps' }); await press('Yes'); await press('Close'); await press('Finish later');
  await open({ start: 'prepare', sounds: [{ id: 'h1', sound: new Blob(['s'], { type: 'audio/webm' }), seconds: 30, fromFile: false }] }); await press('Discard it and start again'); expect(box.words.length + named('Play').length).toBeGreaterThan(0);
});
it('A4 Talk on Home while a refused review waits here: its words are shown, and stay when more is said', async () => {
  box.back = { review: { id: 'r1', session: 's1', mode: 'write' }, lines: [{ id: 'l1', section: 'class', body: 'Refused words', source: 'wrote' }], skills: [], reflections: [], base: 0, shown: {}, state: 'refused', why: 'access' };
  await open({ start: 'talk' }); expect(text()).toContain('Refused words'); await press('Save 1 note'); expect(box.saves[0]).toMatchObject({ took: true, lines: [{ id: 'l1', body: 'Refused words' }] });
});
it('A5 a moment moved to You, then sorted again: still there', async () => {
  box.rows = [row({ notes: [note({})] })]; await open({ start: 'write' }); await type('The room was loud.'); await press('Prepare my review');
  await press('Edit: The ladder was slippery'); await press('Move to'); await press('You'); await press('See or edit'); await press('Sort my words again'); await press('Save 1 note').catch(() => press('Save 2 notes'));
  expect(JSON.stringify([box.saves[0].lines, box.saves[0].reflections])).toContain('ladder');
});
it('A6 draft reopened while the memory cannot be read: a removed moment stays removed, a changed one stays changed', async () => {
  box.rows = [row({ notes: [note({}), note({ id: 'w2', body: 'Second moment', capture: 'c2' })] })]; await open({ start: 'taps' }); await press('Yes'); await press('Keep: The ladder was slippery').catch(async () => { const c = document.querySelectorAll<HTMLElement>('[role=checkbox]')[0]; await act(async () => c.click()); });
  await press('Close'); await press('Finish later'); const kept = JSON.parse([...box.phone.rows.values()][0].words).draft; expect(kept.lines.find((l: any) => l.id === 'w1').on).toBe(false);
  box.unread = true; box.rows = []; await open({ start: 'resume' }); await press('Save 2 notes'); expect(box.saves[0].review.removed).toEqual(['w1']);
});
it('A7 changed on another phone: the moment taken out here is still asked to go', async () => {
  box.rows = [row({ notes: [note({})] })]; await open({ start: 'taps' }); await press('Yes'); const c = document.querySelectorAll<HTMLElement>('[role=checkbox]')[0]; await act(async () => c.click());
  box.fail = [err('changed')]; box.rows = [row({ review: { id: 'r2', revision: 1, aim: null, pace: null }, notes: [note({})] })]; await press('Save 1 note'); await press('Save 1 note'); expect(box.saves[0].review.removed).toEqual(['w1']); expect(box.saves[1].review.removed).toEqual(['w1']);
});
it('A7b changed on another phone: the coach’s correction of a moment is not lost', async () => {
  box.rows = [row({ notes: [note({})] })]; await open({ start: 'taps' }); await press('Edit: The ladder was slippery'); await type('The ladder was dry'); await press('Done');
  box.fail = [err('changed')]; box.rows = [row({ review: { id: 'r2', revision: 1, aim: null, pace: null }, notes: [note({})] })]; await press('Save 1 note'); expect(text()).toContain('The ladder was dry');
});
it('A8 refused review with a corrected moment comes back once, and what was taken out stays out', async () => {
  box.rows = [row({ notes: [note({}), note({ id: 'w2', body: 'Taken out', capture: 'c2' })] })];
  box.back = { review: { id: 'r1', session: 's1', mode: 'taps', removed: ['w2'] }, lines: [{ id: 'w1', section: 'class', body: 'The ladder was dry', source: 'moment', edited: true }], skills: [], reflections: [], base: 0, shown: {}, state: 'refused', why: 'child' };
  await open(); expect.soft(text()).not.toContain('Taken out'); expect.soft(text()).not.toContain('slippery'); await press('Edit: The ladder was dry'); await type('The ladder was wet'); await press('Done'); const b = all().find(x => /^Save \d/.test(x.textContent ?? ''))!; await act(async () => b.click()); await settle();
  const ids = box.saves[0].lines.map((l: any) => l.id); expect(new Set(ids).size).toBe(ids.length);
});
it('A9 My teaching moment with a safety word moved to a child', async () => {
  box.rows = [row({ reflections: [{ id: 'm1', body: 'Rehan hurt his knee', quote: null, at_seconds: null, source: 'moment', theme: null, capture: 'c1', created_at: '' }] })]; await open({ start: 'taps' }); await press('Edit: Rehan hurt his knee'); await press('Move to'); await press('Students'); await press('Rehan Khan', 1); await press('Save 1 note');
  expect.soft(named('Write to a parent')).toHaveLength(0); expect(box.saves[0].lines[0].safety).toBe('injury');
});
it('A10 keep on phone, two sounds, the second row refused: no row says a sound is there that is not', async () => {
  box.engine = mic(); await open(); await press('Start recording'); await press('Stop and listen'); await press('Add more'); await press('Stop and listen'); await press('Prepare my review'); await press('Keep on phone'); const push = box.captures.push.bind(box.captures); box.captures.push = (d: any) => { if (box.captures.length === 1) throw new Error('refused'); return push(d); };
  const b = all().find(x => /^Save \d/.test(x.textContent ?? ''))!; await act(async () => b.click()); await settle(); expect(kinds().filter(k => k === 'sound').length).toBe(box.captures.length);
});
it('A11 double tap on Prepare sends the sound once', async () => { box.engine = mic(); await open(); await press('Start recording'); await press('Stop and listen'); const b = named('Prepare my review')[0]; await act(async () => { b.click(); b.click(); }); await settle(); expect(box.words).toHaveLength(1); });
it('A12 a child who is no longer on any list: the line can be seen', async () => {
  await open({ start: 'taps' }); await press('Rehan Khan'); await press('Quiet today'); await press('Close'); await press('Finish later'); const r = [...box.phone.rows.values()][0], data = JSON.parse(r.words); data.draft.lines[0].student = 'gone'; r.words = JSON.stringify(data); drafts.forget(); await open({ start: 'resume' }); expect(text()).toContain('Quiet today');
});
it('A13 Start again in the second recording: first stays', async () => { box.engine = mic(); await open(); await press('Start recording'); await press('Stop and listen'); await press('Add more'); await press('Start again'); await press('Stop and listen'); expect(text()).toContain('0:02 recorded'); });
it('A14 sheet taken away right after typing: the words stay', async () => { await open({ start: 'write' }); await type('Long words'); await act(async () => { root.render(<LookPreview><React.Fragment /></LookPreview>); }); await wait(700); drafts.forget(); await open(); expect(text()).toContain('unfinished review'); });
it('A16 a second call: resume while the phone is busy, then try again', async () => {
  let end = () => {}; box.engine = { ...mic(), start: async (f: () => void) => { end = f; } }; await open(); await press('Start recording'); await act(async () => { end(); }); await settle(); expect(text()).toContain('Paused'); box.engine = blockedMic(); await press('Resume'); expect(text()).toContain('We can’t use the microphone here'); box.engine = mic(); await press(all().map(x => x.textContent ?? '').find(x => /microphone/i.test(x))!); await press('Stop and listen'); expect(text()).toContain('0:02 recorded');
});
it('A20 left while preparing, then discarded: nothing more is sent', async () => {
  const svc = (await import('../../src/v6/review/services')).reviewServices as any, was = svc.words; let free = () => {}; svc.words = (...x: unknown[]) => { box.words.push(x); return new Promise(r => { free = () => r({ text: 'Rehan was brave.', parts: [] }); }); };
  try { box.engine = mic(); await open(); await press('Start recording'); await press('Stop and listen'); await press('Add more'); await press('Stop and listen'); const b = named('Prepare my review')[0]; await act(async () => b.click()); await press('Close'); await press('Close'); await press('Discard'); expect(closed).toBe(1); expect(box.words).toHaveLength(1); free(); await settle(); free(); await settle(); expect([box.words.length, box.sort.length]).toEqual([1, 0]); } finally { svc.words = was; }
});
it('a guess stands on the child with the mark and the words; one tap takes it off, and what is saved is what the coach left', async () => {
  await open(); await press('Write'); await type('Rehaan was brave. He sang well.'); await press('Prepare my review'); expect(text()).toContain('You said “Rehaan”. We took it as Rehan Khan.'); expect(text()).toContain('“Rehaan was brave.”'); expect(text()).toContain('You said “she” or “he”. We took it as Rehan.'); expect(named('Not Rehan')).toHaveLength(2);
  await press('Not Rehan', 1); expect(text()).toContain('You said he. Who is it?'); expect(named('Answer 1 question to save')).toHaveLength(1); await press('Mira Shah'); expect(named('Not Rehan')).toHaveLength(1); await press('Save 2 notes'); expect(box.saves).toHaveLength(0); /* it was not in sight yet */ await press('Save 2 notes'); expect(box.saves).toHaveLength(0); /* a double tap reads nothing */ await wait(750); await press('Save 2 notes'); expect(box.saves[0].lines.map((l: any) => [l.student, l.body])).toEqual([['rehan', 'Brave'], ['mira1', 'Sang well']]);
});
it('Save goes first to a guess that never was in sight, and saves then; one that was in sight is saved at once', async () => {
  await open(); await press('Write'); await type('Rehaan was brave. Good energy.'); await press('Prepare my review'); await press('Save 2 notes'); expect(box.saves).toHaveLength(0); expect(document.activeElement?.getAttribute('aria-label')).toBe('Edit: Brave'); expect(named('Save 2 notes')).toHaveLength(1); await press('Save 2 notes'); expect(box.saves).toHaveLength(0); await wait(750); await press('Save 2 notes'); expect(box.saves).toHaveLength(1); await press('Done');
  const was = document.elementFromPoint, rect = HTMLElement.prototype.getBoundingClientRect; HTMLElement.prototype.getBoundingClientRect = function () { return { top: 10, bottom: 90, left: 0, right: 100, width: 100, height: 80, x: 0, y: 10, toJSON: () => ({}) }; }; document.elementFromPoint = () => document.querySelector('[data-testid=v6-guess]');
  try { await open(); await press('Write'); await type('Rehaan was brave. Good energy.'); await press('Prepare my review'); await press('Save 2 notes'); expect(box.saves).toHaveLength(2); } finally { document.elementFromPoint = was; HTMLElement.prototype.getBoundingClientRect = rect; }
});
