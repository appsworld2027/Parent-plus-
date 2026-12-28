// V6.6-CHG-41, V6-R-85: the list Recordings. Words only, the coach's own, with what waits on this phone. Fictional names only.
import { describe, expect, it } from 'vitest';
import type { CaptureOut } from '../src/contracts/classReview';
import { shipped as t } from '../src/library';
import type { CaptureData } from '../src/v6/outbox/capture';
import { byAi, kindsIn, lineOf, listOf, original, place, shownKind, type Recording } from '../src/v6/record/recordings/model';

const out = (more: Partial<CaptureOut> = {}): CaptureOut => ({ id: 'c1', revision: 1, session_id: 's1', batch_id: 'b1', class_name: 'Beginners', starts_at: '2026-12-21T10:30:00Z', students: [], mode: 'photo', purpose: 'class', title: 'Photo, Beginners', words: 'Good', points: [], seconds: null, activity_key: null, activity_name: null, has_sound: false, from_file: false, with_ai: false, share: null, created_at: '2026-12-21T11:40:00Z', ...more });
const waits = (id: string, state: 'waiting' | 'refused' = 'waiting', more = {}): CaptureData & { state: 'waiting' | 'refused' } => ({ capture: { id, academy: 'a1', session: 's1', students: ['k1'], mode: 'photo', purpose: 'student', title: 'Kept', words: 'x', points: [], seconds: null }, lines: [], skills: [], reflections: [], shown: { batch: 'b1', className: 'Beginners', startsAt: '2026-12-23T10:30:00Z', children: { k1: 'Aarav' }, at: '2026-12-23T11:40:00Z' }, state, ...more });
const one = (more: Partial<CaptureOut> = {}): Recording => listOf([out(more)], [])[0];

it('newest first, with what waits on this phone in it, and nothing twice', () => {
  const l = listOf([out(), out({ id: 'c2', created_at: '2026-12-22T11:40:00Z' })], [waits('c3'), waits('c2')]); expect(l.map(r => [r.id, r.state])).toEqual([['c3', 'waiting'], ['c2', 'saved'], ['c1', 'saved']]); expect(l[0]).toMatchObject({ className: 'Beginners', students: [{ id: 'k1', name: 'Aarav' }] }); expect(listOf([], [waits('c3', 'refused', { hint: 'agreement' })])[0]).toMatchObject({ state: 'refused', hint: 'agreement' });
});
describe('a line of the list', () => {
  const zone = 'Asia/Kolkata';
  it('kind, length, day and what is left', () => {
    expect(lineOf(one(), t, zone)).toBe('Photo · 21 Dec · words only'); expect(lineOf(one({ mode: 'video', has_sound: true, seconds: 12 }), t, zone)).toBe('Audio 0:12 · 21 Dec · sound of a video'); expect(lineOf(one({ mode: 'video', seconds: 12 }), t, zone)).toBe('Video 0:12 · 21 Dec · words only');
    expect(lineOf(one({ mode: 'audio', has_sound: true, seconds: 75 }), t, zone)).toBe('Audio 1:15 · 21 Dec · original kept'); expect(lineOf(one({ mode: 'text' }), t, zone)).toBe('Note · 21 Dec'); expect(lineOf({ ...one(), state: 'waiting' }, t, zone)).toContain('waits on this phone'); expect(lineOf({ ...one(), state: 'refused' }, t, zone)).toContain('not saved');
  });
  it('the day is the academy’s', () => { expect(lineOf(one({ created_at: '2026-12-21T19:00:00Z' }), t, zone)).toContain('22 Dec'); });
  it('only the kinds that are there can be chosen; a kept sound of a video is Audio', () => { const l = listOf([out(), out({ id: 'c2', mode: 'video', has_sound: true }), out({ id: 'c3', mode: 'text' })], []); expect(kindsIn(l)).toEqual(['audio', 'photo', 'text']); expect(l.filter(r => shownKind(r) === 'audio').map(r => r.id)).toEqual(['c2']); });
});
describe('one recording', () => {
  it('where it belongs', () => { expect(place(one({ purpose: 'student', students: [{ id: 'k1', name: 'Aarav' }, { id: 'k2', name: 'Diya' }] }), t)).toBe('Aarav, Diya'); expect(place(one(), t)).toBe('The class'); expect(place(one({ purpose: 'me' }), t)).toBe('My teaching'); expect(place(one({ purpose: 'keep' }), t)).toBe('Not linked'); expect(place(one({ purpose: 'review' }), t)).toBe('Class review'); });
  it('what became of the original', () => { const say = (m: Partial<CaptureOut>) => t(original(one(m))); expect(say({ mode: 'text' })).toBe('Written by you'); expect(say({ mode: 'video', has_sound: true })).toBe('Sound kept on this device, video deleted'); expect(say({ mode: 'video' })).toBe('Video deleted'); expect(say({ mode: 'photo' })).toBe('Photo deleted'); expect(say({ mode: 'audio', has_sound: true })).toBe('Original kept on this device'); expect(say({ mode: 'audio' })).toBe('Original not kept'); });
  it('words AI wrote are never shown as the coach’s own', () => { expect(byAi(one({ mode: 'video', words: '0:02 The easel is set up.' }))).toBe(true); expect(byAi(one({ mode: 'video', words: 'x', points: [{ body: 'p', source: 'ai_saw' }] }))).toBe(true); expect(byAi(one({ mode: 'video', words: 'We drew' }))).toBe(false); expect(byAi(one({ mode: 'text', words: '4:00 we met' }))).toBe(false); });
});
