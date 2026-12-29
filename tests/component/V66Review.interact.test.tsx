// @vitest-environment happy-dom
// V6.6-CHG-36: the class review as a coach does it. Nothing is sent before "Prepare my review", nothing saved before Save; it works by taps only and without any service. Invented children.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const box = vi.hoisted(() => ({ words: [] as unknown[], sort: [] as unknown[], saves: [] as any[], fail: [] as unknown[], back: null as unknown, online: true, engine: null as unknown, rows: [] as any[], wait: null as null | Promise<void>, go: [] as unknown[], captures: [] as any[], noRow: false, unread: false, late: null as null | Promise<void>, hold: null as null | Promise<void>, heard: null as unknown, phone: { rows: new Map<string, any>(), full: false, silent: false, slow: null as null | Promise<void> }, role: 'owner' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a1', role: box.role } }) }));
vi.mock('../../src/v6/shell/context', () => ({ useShell: () => ({ go: (...a: unknown[]) => box.go.push(a), record: () => undefined, review: () => undefined }) }));
vi.mock('../../src/v6/record/store/here', async () => { const r = { ...await import('../../src/v6/record/store/store'), ...await import('../../src/v6/record/store/memory') }; return { onThisPhone: r.phoneStore((() => { const shelf = r.memoryShelf(); shelf.all = box.phone.rows; // the browser's store is a shelf in memory; `rows` is what a test looks at
  return { ...shelf, rows: async () => { if (box.phone.silent) throw new r.PhoneError('failed', 'no answer'); if (box.phone.slow) await box.phone.slow; return [...box.phone.rows.values()]; }, change: async (work: Parameters<typeof shelf.change>[0]) => { const c = work([...box.phone.rows.values()]); if (box.phone.full && c.put?.length) throw new Error('full'); c.drop?.forEach(k => box.phone.rows.delete(k)); c.put?.forEach(x => box.phone.rows.set(x.key, x)); await shelf.change(() => ({ sounds: c.sounds, dropSounds: c.dropSounds })); } }; })()) }; });
vi.mock('../../src/voice/Recorder', () => ({ createWebEngine: () => box.engine }));
vi.mock('../../src/v6/review/services', () => ({ reviewServices: { online: () => box.online, words: async (...a: unknown[]) => { box.words.push(a); if (box.hold) await box.hold; if (box.heard) return (box.heard as () => unknown)(); return { text: 'Rehan was brave.', parts: [{ at: 1, text: 'Rehan was brave.' }] }; }, sort: async (r: unknown) => { box.sort.push(r); if (box.late) await box.late; throw Object.assign(new Error('x'), { code: 'OFF' }); } } }));
vi.mock('../../src/v6/outbox', () => ({ keepReview: async (d: unknown) => { box.saves.push(d); if (box.wait) await box.wait; const e = box.fail.shift(); if (e) throw e; return 'saved'; }, queuedReview: async () => box.back, dropReview: async () => undefined, queuedReviews: async () => [], useKept: () => '', KEPT: () => 'outbox.kept', useOutbox: () => ({ refused: [] }), keepCapture: async (d: unknown) => { box.captures.push(d); if (box.noRow) throw new Error('x'); return { how: 'saved', state: 'alone' }; } }));
vi.mock('../../src/v6/memory/service', async real => ({ ...(await real<object>()), loadClasses: async () => box.rows }));
vi.mock('../../src/v6/review/useReview', () => {
  const kids = [{ id: 'mira1', name: 'Mira Shah' }, { id: 'mira2', name: 'Mira Iyer' }, { id: 'rehan', name: 'Rehan Khan' }], world = { about: { session: 's1', batch: 'b1', name: 'Saplings', startsAt: '2026-12-21T10:30:00Z', endsAt: '2026-12-21T11:30:00Z' }, facts: { children: kids, everyone: [], activities: [{ key: 'own:beam walk', name: 'Beam walk' }], done: [], skills: ['balance'], pack: 'gymnastics', topic: 'Balancing', course: 'gymnastics', month: 1, week: 1, lesson: 'Balancing' }, ready: true, failed: false, again: () => undefined, timeZone: 'Asia/Kolkata', academy: 'a1', owner: 'u1', away: new Set<string>() };
  return { useReview: () => ({ ...world, memory: { days: box.unread ? null : [], rows: box.rows, children: kids, failed: box.unread, again: () => undefined } }) };
});
import { LookPreview } from '../../src/ui/v6/look';
import { drafts } from '../../src/v6/review/drafts';
import { unfinished } from '../../src/v6/record/capture/unfinished';
import { ReviewSheet } from '../../src/v6/review/ReviewSheet';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLElement, root: Root, closed = 0;
const settle = () => act(async () => { for (let i = 0; i < 12; i++) await new Promise(r => setTimeout(r, 0)); });
const open = async (ask: object = {}) => { await act(async () => { root.render(<LookPreview><ReviewSheet ask={ask} onClose={() => { closed++; root.render(<LookPreview><React.Fragment /></LookPreview>); }} /></LookPreview>); }); await settle(); };
const all = () => [...document.querySelectorAll<HTMLElement>('[role=button],button,[role=checkbox]')], named = (n: string) => all().filter(b => (b.getAttribute('aria-label') ?? b.textContent) === n);
const press = async (n: string, at = 0) => { const b = named(n)[at]; if (!b) throw new Error(`no "${n}" in: ${all().map(x => x.getAttribute('aria-label') ?? x.textContent).join(' | ')}`); await act(async () => { b.click(); }); await settle(); };
const type = async (text: string) => { const f = document.querySelector('textarea')!; await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(f, text); f.dispatchEvent(new Event('input', { bubbles: true })); }); };
const text = () => document.body.textContent ?? '';
beforeEach(() => { Object.assign(box, { words: [], sort: [], saves: [], fail: [], back: null, online: true, engine: null, rows: [], wait: null, go: [], captures: [], noRow: false, unread: false, hold: null, heard: null, role: 'owner' }); box.phone.rows.clear(); box.phone.full = false; box.phone.silent = false; box.phone.slow = null; closed = 0; drafts.forget(); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); });

it('write, prepare, answer who is meant, save: only then something is saved, and where it went is said', async () => {
  await open(); await press('Write'); expect(text()).toContain('If you tap Prepare my review'); await type('Mira was shy. The beam walk worked well. Rehan was brave.'); expect(box.sort).toEqual([]);
  await press('Prepare my review'); expect(box.sort).toHaveLength(1); expect(text()).toContain('Which Mira?'); await press('Answer 1 question to save'); expect(box.saves).toEqual([]);
  await press('Mira Iyer'); await press('Partly'); expect(box.saves).toEqual([]); await press('Save 4 notes');
  expect(box.saves).toHaveLength(1); expect(box.saves[0].lines.map((l: any) => [l.section, l.student, l.body])).toEqual([['student', 'mira2', 'Shy'], ['class', null, 'Beam walk worked well'], ['student', 'rehan', 'Brave']]); expect(box.saves[0].review).toMatchObject({ aim: 'part', mode: 'write' });
  expect(text()).toContain('Done, Coach'); expect(text()).toContain('Parents have not been told anything.'); await press('Done'); expect(closed).toBe(1);
});
it('by taps only, with no connection', async () => { box.online = false; await open(); await press('Taps'); expect(text()).toContain('No recording this time'); expect(named('Nothing to save yet')).toHaveLength(1); await press('Rehan Khan'); await press('Joined in well'); await press('Yes'); await press('Save 2 notes'); expect(box.saves[0]).toMatchObject({ review: { mode: 'taps', aim: 'yes' }, lines: [{ student: 'rehan', source: 'tapped' }] }); expect(box.words).toEqual([]); });
it('a double tap on Save is one save', async () => { let free = () => {}; box.wait = new Promise<void>(r => { free = r; }); await open({ start: 'taps' }); await press('Yes'); const b = named('Save 1 note')[0]; await act(async () => { b.click(); b.click(); }); free(); await settle(); expect(box.saves).toHaveLength(1); });
it('another phone saved first: said so, nothing lost, and Save adds to the newer one', async () => {
  await open({ start: 'taps' }); await press('Rehan Khan'); await press('Quiet today'); box.fail = [Object.assign(new Error('x'), { code: '40001', hint: 'changed' })];
  box.rows = [{ session_id: 's1', mine: true, review: { id: 'r-other', revision: 2, aim: 'yes', pace: null }, notes: [], reflections: [], done: [] }]; await press('Save 1 note'); expect(text()).toContain('reviewed on another phone'); expect(text()).toContain('Quiet today');
  await press('Save 1 note'); expect(box.saves[1]).toMatchObject({ base: 2, review: { id: 'r-other', aim: 'yes' } }); expect(box.saves[1].lines[0].id).toBe(box.saves[0].lines[0].id); expect(text()).toContain('Saved');
});
it('a save that fails keeps the lines', async () => { await open({ start: 'taps' }); await press('Yes'); box.fail = [Object.assign(new Error('x'), { code: '42501' })]; await press('Save 1 note'); expect(text()).toContain('Not saved. Your lines are still here.'); expect(named('Save 1 note')).toHaveLength(1); });
it('no microphone: three other ways', async () => { await open(); await press('Start recording'); expect(text()).toContain('We can’t use the microphone here'); await press('Use a few taps'); expect(text()).toContain('Check your review'); });
it('talk, pause, go on, listen; the sound is sent only by Prepare', async () => {
  let n = 0; box.engine = { start: async () => { n++; }, stop: async () => ({ blob: new Blob([`s${n}`], { type: 'audio/webm' }), seconds: 1, mime: 'audio/webm' }), cancel: () => undefined, pause: () => undefined, resume: () => undefined, seconds: () => 1, soFar: async () => null };
  await open(); await press('Start recording'); expect(text()).toContain('Recording on this phone'); await press('Pause'); expect(text()).toContain('Paused'); await press('Resume'); await press('Stop and listen'); expect(text()).toContain('Listen back'); expect(text()).toContain('is not kept there. AI sorts your words into class, students and you.'); expect(box.words).toEqual([]);
  await press('Prepare my review'); expect(box.words).toHaveLength(1); expect(text()).toContain('Check your review');
});
it('offline at Prepare: the recording waits here', async () => { box.engine = { start: async () => undefined, stop: async () => ({ blob: new Blob(['s'], { type: 'audio/webm' }), seconds: 1, mime: 'audio/webm' }), cancel: () => undefined, pause: () => undefined, resume: () => undefined, seconds: () => 1, soFar: async () => null }; await open(); await press('Start recording'); await press('Stop and listen'); box.online = false; await press('Prepare my review'); expect(text()).toContain('You’re offline'); await press('Back to my words'); expect(text()).toContain('Listen back'); expect(box.words).toEqual([]); });
it('closing asks; finished later it is offered again', async () => {
  await open({ start: 'taps' }); await press('Rehan Khan'); await press('Quiet today'); await press('Close'); expect(text()).toContain('Nothing is saved yet'); expect(closed).toBe(0); await press('Finish later'); expect(closed).toBe(1);
  await open(); expect(text()).toContain('You have an unfinished review'); await press('Continue my draft'); expect(text()).toContain('Quiet today');
});
it('the exact words stand behind a line, and a safety word is never an idea', async () => { await open({ start: 'write' }); await type('Rehan needs practice with balance and hurt his knee.'); await press('Prepare my review'); expect(text()).toContain('never offered for a parent'); expect(text()).toContain('You said Rehan. Who is it?') /* a safety line is always asked (P314, 28 Dec 2026) */; await press('Rehan Khan'); expect(text()).toContain('never offered for a parent'); expect(named('AI idea')).toEqual([]); await press('You wrote'); expect(text()).toContain('“Rehan needs practice with balance and hurt his knee.”'); });

/* ---------- on this phone, and what can go wrong (P356) ---------- */
const mic = () => ({ start: async () => undefined, stop: async () => ({ blob: new Blob(['s'], { type: 'audio/webm' }), seconds: 1, mime: 'audio/webm' }), cancel: () => undefined, pause: () => undefined, resume: () => undefined, seconds: () => 1, soFar: async () => null });
const wait = (ms: number) => act(async () => { await new Promise(r => setTimeout(r, ms)); });
const kinds = () => [...box.phone.rows.values()].map((r: any) => r.kind);
it('a page that is closed without a word loses nothing: the draft and its sound come from the phone', async () => {
  box.engine = mic(); await open(); await press('Start recording'); await press('Stop and listen'); await wait(750); expect(kinds()).toEqual(['draft']);
  await act(async () => { root.render(<LookPreview><React.Fragment /></LookPreview>); }); drafts.forget(); await open(); expect(text()).toContain('You have an unfinished review'); await press('Continue my draft'); expect(text()).toContain('0:01 recorded'); expect(named('Play')[0].getAttribute('aria-disabled')).not.toBe('true');
});
it('"Continue" on Home goes on without asking twice', async () => { await open({ start: 'taps' }); await press('Rehan Khan'); await press('Quiet today'); await press('Close'); await press('Finish later'); await open({ start: 'resume' }); expect(text()).toContain('Quiet today'); });
it('discarded and saved drafts leave the phone', async () => {
  await open({ start: 'taps' }); await press('Yes'); await wait(750); expect(kinds()).toEqual(['draft']); await press('Close'); await press('Discard'); expect(closed).toBe(1); expect(kinds()).toEqual([]);
  await open({ start: 'taps' }); await press('Yes'); await wait(750); await press('Save 1 note'); await wait(750); expect(kinds()).toEqual([]);
});
it('the sound is deleted on save, unless the coach keeps it: then it is on this phone only, and Recordings has a row without it', async () => {
  for (const keep of [false, true]) {
    box.engine = mic(); box.captures = []; await open(); await press('Start recording'); await press('Stop and listen'); await press('Prepare my review'); expect(named('Delete on save')[0].getAttribute('aria-pressed')).toBe('true'); if (keep) await press('Keep on phone'); await press('Save 1 note');
    expect(text()).toContain(keep ? 'stays on this phone only' : 'The recording is deleted'); expect(kinds()).toEqual(keep ? ['sound'] : []); expect(box.captures.map(c => c.capture)).toEqual(keep ? [expect.objectContaining({ purpose: 'review', session: 's1', has_sound: true, title: 'Class review, Saplings' })] : []); expect(JSON.stringify([box.saves, box.captures])).not.toMatch(/blob|webm/); await press('Done');
  }
});
it('a phone that cannot keep the sound says so and saves nothing yet', async () => { box.engine = mic(); await open(); await press('Start recording'); await press('Stop and listen'); await press('Prepare my review'); box.phone.full = true; await press('Keep on phone'); await press('Save 1 note'); expect(text()).toContain('This phone can’t keep the sound'); expect(box.saves).toEqual([]); await press('Delete on save'); await press('Save 1 note'); expect(box.saves).toHaveLength(1); });
it('deleted on another phone: said so, and Save makes a new one', async () => { await open({ start: 'taps' }); await press('Yes'); box.fail = [Object.assign(new Error('x'), { code: '40001', hint: 'deleted' })]; await press('Save 1 note'); expect(text()).toContain('deleted on another phone'); await press('Save 1 note'); expect(box.saves[1].review.id).not.toBe(box.saves[0].review.id); expect(box.saves[1].base).toBe(0); });
it('a class cancelled meanwhile keeps its notes, and the coach is told', async () => { await open({ start: 'taps' }); await press('Yes'); box.rows = [{ session_id: 's1', mine: true, cancelled: true, review: { id: 'r', revision: 1 }, notes: [], reflections: [], done: [] }]; await press('Save 1 note'); await settle(); expect(text()).toContain('cancelled meanwhile'); });
it('writing to a parent is offered to the owner only, and never for a line with a safety word', async () => {
  for (const [role, words, offered] of [['owner', 'Rehan was brave.', 1], ['coach', 'Rehan was brave.', 0], ['admin', 'Rehan was brave.', 0], ['owner', 'Rehan hurt his knee.', 0]] as const) { box.role = role; await open({ start: 'write' }); await type(words); await press('Prepare my review'); if (/hurt/.test(words)) await press('Rehan Khan'); await press('Save 1 note'); expect(named('Write to a parent')).toHaveLength(offered); await press('Done'); }
});
it('a line is moved to another place, to a child only by name', async () => {
  await open({ start: 'write' }); await type('The room was loud.'); await press('Prepare my review'); await press('Edit: The room was loud'); await press('Move to'); await press('You'); await press('Save 1 note'); expect(box.saves[0]).toMatchObject({ lines: [], reflections: [{ body: 'The room was loud' }] }); await press('Done');
  await open({ start: 'write' }); await type('The room was loud.'); await press('Prepare my review'); await press('Edit: The room was loud'); await press('Move to'); await press('Students'); await press('Rehan Khan'); await press('Save 1 note'); expect(box.saves[1].lines).toEqual([expect.objectContaining({ section: 'student', student: 'rehan' })]);
});
it('a microphone that is refused when recording again takes nothing away', async () => { box.engine = mic(); await open(); await press('Start recording'); await press('Stop and listen'); box.engine = null; await press('Record again'); expect(text()).toContain('We can’t use the microphone here'); await press('Close'); await press('Keep reviewing'); expect(text()).toContain('0:01 recorded'); });
it('what was kept before cannot be read: the coach can still review', async () => { box.unread = true; await open({ start: 'taps' }); await press('Yes'); await press('Save 1 note'); expect(box.saves).toHaveLength(1); });
it('a joined save that is refused brings all its lines to the screen, and what is removed there is not saved', async () => {
  await open({ start: 'taps' }); await press('Rehan Khan'); await press('Quiet today'); box.fail = [Object.assign(new Error('x'), { code: '42501', hint: 'access' })]; const earlier = { review: { id: 'r0', session: 's1', mode: 'write' }, lines: [{ id: 'e1', section: 'class', body: 'Said offline before', source: 'wrote' }], skills: [], reflections: [], base: 0, shown: {}, state: 'refused', why: 'access' };
  box.back = earlier; await press('Save 1 note'); expect(text()).toContain('Said offline before'); await press('Edit: Said offline before'); await press('Remove'); await press('Save 1 note'); expect(box.saves[1]).toMatchObject({ took: true }); expect(box.saves[1].lines.map((l: any) => l.body)).toEqual(['Quiet today']);
});
it('handed over by Record while a review is unfinished: nothing is lost, and nothing is sent before the tap', async () => {
  const handed = { start: 'prepare', sounds: [{ id: 'h1', sound: new Blob(['s'], { type: 'audio/webm' }), seconds: 30, fromFile: false }] };
  for (const [way, words] of [['Continue my draft', 1], ['Discard it and start again', 0]] as const) { box.saves = []; box.words = []; await open({ start: 'taps' }); await press('Rehan Khan'); await press('Quiet today'); await press('Close'); await press('Finish later'); await open(handed); await press(way); expect(text()).toContain('0:30 recorded'); expect(box.words).toEqual([]); await press('Prepare my review'); expect(text().includes('Quiet today✓') || named('Edit: Quiet today').length > 0).toBe(!!words); expect(named('Edit: Brave')).toHaveLength(1); await press('Close'); await press('Discard'); }
});
it('a line about a child nobody can read any more is shown, and can be removed', async () => { box.rows = [{ session_id: 's1', mine: true, review: null, reflections: [], done: [], notes: [{ id: 'n1', section: 'student', student: 'left', body: 'Smiled', quote: null, at_seconds: null, source: 'moment', edited: false, activity_key: null, activity_name: null, worked: null, skills: [], safety: null, capture: null }] }]; await open({ start: 'taps' }); expect(text()).toContain('A child who is not on your list any more'); await press('Edit: Smiled'); await press('Remove'); expect(named('Nothing to save yet')).toHaveLength(1); });
it('two phones: what the other one saved is shown beside these lines', async () => {
  await open({ start: 'taps' }); await press('Rehan Khan'); await press('Quiet today'); box.fail = [Object.assign(new Error('x'), { code: '40001', hint: 'changed' })]; box.rows = [{ session_id: 's1', mine: true, review: { id: 'r2', revision: 1, aim: 'yes', pace: null }, notes: [{ id: 'z1', student_name: 'Mira Shah', body: 'Balanced alone' }], reflections: [{ id: 'z2', body: 'Shorter start' }], done: [] }];
  await press('Save 1 note'); expect(text()).toContain('Saved on your other phone'); expect(text()).toContain('Mira Shah: Balanced alone'); expect(text()).toContain('Shorter start'); expect(text()).toContain('Quiet today');
  await press('Close'); await press('Finish later'); await open({ start: 'resume' }); expect(text()).toContain('Saved on your other phone'); expect(text()).toContain('Mira Shah: Balanced alone');
});
it('the words changed under "See or edit" are not lost by the cross, nor while they are sorted', async () => {
  await open({ start: 'write' }); await type('Rehan was brave.'); await press('Prepare my review'); await press('See or edit'); await type('Rehan was calm.'); await press('Close'); await press('Keep reviewing'); expect(document.querySelector('textarea')!.value).toBe('Rehan was calm.');
  await press('Sort my words again'); expect(named('Edit: Calm')).toHaveLength(1); expect(document.querySelector('textarea')).toBeNull();
});
it('while it is prepared there is nothing to press but the cross, and the words that were heard stand as in V6: closed, under "What you said"', async () => {
  let answer = () => {}; box.late = new Promise<void>(r => { answer = r; }); box.engine = mic(); await open(); await press('Start recording'); await press('Stop and listen'); await press('Prepare my review');
  expect(all().map(b => b.getAttribute('aria-label') ?? b.textContent)).toEqual(['Close']); answer(); await settle(); box.late = null; expect(text()).toContain('What you said'); expect(text()).not.toContain('What we heard'); expect(named('See or edit')).toHaveLength(1); expect(text()).not.toContain('“Rehan was brave.”');
});
it('words changed under "See or edit" are never left out in silence by Save, and nothing is sent by it', async () => {
  await open({ start: 'write' }); await type('Rehan was brave.'); await press('Prepare my review'); await press('See or edit'); await type('Rehan was calm.'); const sent = box.sort.length; await press('Save 1 note'); expect(box.saves).toEqual([]); expect(box.sort).toHaveLength(sent); expect(text()).toContain('You changed your words');
  await press('Sort my words again'); await press('Save 1 note'); expect(box.saves[0].lines.map((l: any) => l.body)).toEqual(['Calm']);
});
it('words opened and not changed, or closed again, do not hold Save back', async () => { await open({ start: 'write' }); await type('Rehan was brave.'); await press('Prepare my review'); await press('See or edit'); await press('Save 1 note'); expect(box.saves).toHaveLength(1); });
for (const how of ['Save', 'Finish later'] as const) it(`a store that never answers does not hold ${how} back`, async () => {
  const never = () => new Promise<never>(() => undefined), stuck = [vi.spyOn(drafts, 'keep').mockImplementation(never), vi.spyOn(drafts, 'discard').mockImplementation(never)];
  await open({ start: 'taps' }); await press('Yes'); if (how === 'Save') { await press('Save 1 note'); await wait(2100); expect(box.saves).toHaveLength(1); expect(text()).toContain('Done, Coach'); }
  else { await press('Close'); await press('Finish later'); await wait(2100); expect(text()).toContain('This phone can’t keep the draft'); await press('Finish later'); expect(closed).toBe(1); }
  stuck.forEach(x => x.mockRestore());
});
it('Record lets go of a recording only when the review holds it on this phone', async () => {
  const ask = { start: 'prepare', from: 'h1', sounds: [{ id: 'h1', sound: new Blob(['s'], { type: 'audio/webm' }), seconds: 30, fromFile: false }] }; const drop = vi.spyOn(unfinished, 'drop').mockResolvedValue(undefined as never);
  await open(ask); expect(drop).not.toHaveBeenCalled(); await wait(800); expect(kinds()).toContain('draft'); expect(drop).toHaveBeenCalledExactlyOnceWith({ owner: 'u1', academy: 'a1' }, 'h1'); drop.mockRestore();
});
const piece = (n = 3) => ({ ...mic(), soFar: async () => ({ blob: new Blob(['x'.repeat(n)], { type: 'audio/webm' }), seconds: n, mime: 'audio/webm' }) });
const dropped = async () => { await act(async () => { root.render(<LookPreview><React.Fragment /></LookPreview>); }); drafts.forget(); };
it('a recording under way, or paused, is on the phone: a page that is dropped loses seconds, not everything', async () => {
  box.engine = piece(); await open(); await press('Start recording'); await press('Pause'); await settle(); expect(kinds()).toEqual(['draft']); await dropped(); await open(); expect(text()).toContain('You have an unfinished review'); await press('Continue my draft'); expect(text()).toContain('0:03 recorded'); await press('Close'); await press('Discard');
});
it('another app comes to the front: what was said is written at once, and the coach comes back to it', async () => {
  box.engine = piece(); await open(); await press('Start recording'); const hide = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true); await act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); await settle(); hide.mockRestore();
  expect(kinds()).toEqual(['draft']); expect(text()).toContain('Paused'); await press('Stop and listen').catch(() => undefined); expect(text()).toContain('recorded');
});
it('steady typing is kept within two seconds', async () => { await open({ start: 'write' }); let words = ''; for (let i = 0; i < 9; i++) { words += 'abc '; await type(words); await wait(300); } expect(kinds()).toEqual(['draft']); }, 15000);
it('a store that never answers does not hold the review back', async () => { const load = vi.spyOn(drafts, 'load').mockReturnValue(new Promise(() => undefined)); await open(); expect(text()).not.toContain('Tap and talk'); await wait(2100); expect(text()).toContain('Tap and talk'); load.mockRestore(); });
it('left while preparing and prepared again: the sound is asked for once', async () => { box.engine = mic(); await open(); await press('Start recording'); await press('Stop and listen'); let go = () => {}; box.hold = new Promise<void>(r => { go = r; }); await press('Prepare my review'); await press('Close'); await press('Prepare my review'); go(); await settle(); expect(box.words).toHaveLength(1); expect(text()).toContain('Check your review'); });
for (const begun of [false, true]) it(`the store answers after three seconds, ${begun ? 'something was begun: the older review is offered afterwards' : 'nothing was begun: the older review is offered at once'}`, async () => {
  await open({ start: 'taps' }); await press('Rehan Khan'); await press('Quiet today'); await press('Close'); await press('Finish later'); drafts.forget(); let answer = () => {}; box.phone.slow = new Promise<void>(r => { answer = r; });
  await open({ start: 'write' }); await wait(2100); expect(document.querySelector('textarea')).not.toBeNull(); if (begun) { await type('Mira Iyer sang.'); await wait(700); } answer(); await settle(); await wait(50);
  if (begun) { expect(document.querySelector('textarea')!.value).toBe('Mira Iyer sang.'); await press('Prepare my review'); await press('Save 1 note'); expect(box.saves[0].lines.map((l: any) => l.body)).toEqual(['Sang']); await press('Done'); expect(drafts.of('u1', 'a1')?.draft.lines.map(l => l.text)).toEqual(['Quiet today']); await open(); }
  expect(text()).toContain('You have an unfinished review'); await press('Continue my draft'); expect(text()).toContain('Quiet today');
}, 15000);
it('preparing: a step is ticked only when it is done, and the last one works until the review opens', async () => {
  const ticks = () => (document.querySelector('[role=status]')?.textContent ?? '').split('✓').length - 1; let words = () => {}, sort = () => {}; box.hold = new Promise<void>(r => { words = r; }); box.late = new Promise<void>(r => { sort = r; }); box.engine = mic();
  await open(); await press('Start recording'); await press('Stop and listen'); await press('Prepare my review'); await wait(1600); expect(text()).toContain('Turning your recording into words'); expect(ticks()).toBe(0);
  words(); await settle(); expect(ticks()).toBe(2); await wait(1600); expect(ticks()).toBe(2); expect(text()).toContain('Preparing your review'); sort(); await settle(); expect(text()).toContain('Check your review');
  let again = () => {}; box.late = new Promise<void>(r => { again = r; }); await press('See or edit'); await type('Rehan was calm.'); await press('Sort my words again'); expect(ticks()).toBe(2); again(); await settle(); box.late = null; expect(named('Edit: Calm')).toHaveLength(1);
});
it('the store gave up and comes back: a new review is saved, and the older unfinished one is offered (QA-DEF-15112)', async () => {
  await open({ start: 'taps' }); await press('Rehan Khan'); await press('Quiet today'); await press('Close'); await press('Finish later'); drafts.forget(); box.phone.silent = true;
  await open({ start: 'write' }); await type('Mira Iyer sang.'); await press('Prepare my review'); box.phone.silent = false; await press('Save 1 note'); expect(box.saves[0].lines.map((l: any) => l.body)).toEqual(['Sang']); await press('Done');
  expect(drafts.of('u1', 'a1')?.draft.lines.map(l => l.text)).toEqual(['Quiet today']); await open(); expect(text()).toContain('You have an unfinished review');
});
/* P392: what was badly heard stays marked, and missing words are told. */
const handedSounds = (...ids: string[]) => ({ start: 'prepare', sounds: ids.map(id => ({ id, sound: new Blob(['s'], { type: 'audio/webm' }), seconds: 5, fromFile: false })) });
it('a kept draft opened and sorted again: a badly heard name stays unticked and marked', async () => {
  const bad = { text: 'Rehan was shy.', parts: [{ at: 1, text: 'Rehan was shy.', unsure: ['Rehan', 'was', 'shy'] }] }; box.heard = () => bad;
  await open(handedSounds('u1')); const kept = () => all().filter(b => b.getAttribute('role') === 'checkbox').map(b => b.getAttribute('aria-checked')); expect(kept()).toEqual(['false']);
  await press('Close'); await press('Finish later'); await open({ start: 'resume' }); await press('See or edit'); await type('Rehan was shy. We sang.'); await press('Sort my words again');
  expect(kept().sort()).toEqual(['false', 'true']); expect(text()).toContain('Heard unclearly: ');
});
it('one recording of two gave no words: the coach is told', async () => {
  let n = 0; box.heard = () => { if (n++) throw Object.assign(new Error(), { code: 'NO_WORDS' }); return { text: 'Rehan was brave.', parts: [{ at: 1, text: 'Rehan was brave.' }] }; };
  await open(handedSounds('n1', 'n2')); expect(text()).toContain('We heard no words in part of your recording'); expect(text()).toContain('Brave');
});
/* P409: a page that was reloaded has the marks of an earlier recording on the kept lines only. */
const doubtful = () => ({ text: 'Rehan was shy today.', parts: [{ at: 0, text: 'Rehan was shy today.', unsure: ['Rehan'] }] }), rehan = () => [...box.phone.rows.values()].flatMap(r => JSON.parse(r.words).draft?.lines ?? []).filter((l: any) => l.student === 'rehan');
const kept = async (change: (draft: any) => void = () => undefined) => { box.engine = { start: async () => undefined, stop: async () => ({ blob: new Blob(['s'], { type: 'audio/webm' }), seconds: 1, mime: 'audio/webm' }), cancel: () => undefined, pause: () => undefined, resume: () => undefined, seconds: () => 1, soFar: async () => null }; box.heard = doubtful; await open(); await press('Start recording'); await press('Stop and listen'); await press('Prepare my review'); await press('Close'); await press('Finish later'); const r = [...box.phone.rows.values()].find(x => JSON.parse(x.words).draft)!, data = JSON.parse(r.words); change(data.draft); r.words = JSON.stringify(data); drafts.forget(); box.heard = () => ({ text: 'We sang.', parts: [{ at: 0, text: 'We sang.' }] }); await open({ start: 'resume' }); };
it('reloaded, then "Add more" to the kept words: a badly heard name is not ticked', async () => {
  await kept(x => { x.step = 'hear'; x.sounds[0].done = true; }); await press('Add more'); await press('Stop and listen'); await press('Prepare my review'); expect(text()).toContain('We sang'); await press('Close'); await press('Finish later'); expect(rehan()).toMatchObject([{ guess: true, on: false, unsure: ['Rehan'] }]);
});
it('reloaded, then another recording from Record: the same', async () => {
  await kept(); await act(async () => root.unmount()); root = createRoot(host); drafts.forget(); await open({ start: 'prepare', sounds: [{ id: 'h2', sound: new Blob(['s'], { type: 'audio/webm' }), seconds: 3, fromFile: false }] }); await press('Continue my draft'); if (named('Prepare my review').length) await press('Prepare my review'); expect(text()).toContain('We sang'); await press('Close'); await press('Finish later'); expect(rehan()).toMatchObject([{ guess: true, on: false, unsure: ['Rehan'] }]);
});
