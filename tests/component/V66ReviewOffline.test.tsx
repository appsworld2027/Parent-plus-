// @vitest-environment happy-dom
// QA-DEF-15042: the class review without a connection, and what it knows of its class: the classes, else what Home read, else it says that it cannot be read. Invented children.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const box = vi.hoisted(() => ({ online: true, rows: null as any, failed: false, home: null as any, days: null as any, memoryFailed: false, lesson: false }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/ui/useOnline', () => ({ useOnline: () => box.online, isOnline: () => box.online }));
vi.mock('../../src/v6/shell/seen', () => ({ seen: { read: async () => { if (!box.home) throw new Error('none'); return box.home; }, onForget: () => undefined } }));
vi.mock('../../src/v6/record/check/around', () => ({ fromToday: (r: unknown) => r }));
vi.mock('../../src/v6/classes/useClasses', () => ({ useClasses: () => ({ rows: box.rows, now: new Date('2026-12-21T11:40:00Z'), failed: box.failed, reload: () => undefined, key: 'u1|a1', academyId: 'a1', userId: 'u1', timezone: 'Asia/Kolkata' }) }));
vi.mock('../../src/v6/classes/model', () => ({ classesOf: (r: any) => r.classes }));
vi.mock('../../src/v6/classes/lesson', () => ({ useLesson: () => ({ pack: null, plan: null, ready: box.lesson }), useClassFacts: () => ({ course: '', week: 0 }) }));
vi.mock('../../src/v6/classes/activities', () => ({ activitiesOf: () => [] }));
vi.mock('../../src/v6/memory', () => ({ useMemory: () => ({ days: box.days, rows: [], children: [], failed: box.memoryFailed, again: () => undefined }), ownRow: () => null, waitingReviews: (all: unknown[]) => all }));
import { useReview, type ReviewWorld } from '../../src/v6/review/useReview';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const kid = { id: 'k1', name: 'Rehan Khan' }, one = (id: string) => ({ id, batchId: 'b1', name: 'Saplings', over: true, students: [kid], session: { starts_at: '2026-12-21T10:30:00Z', ends_at: '2026-12-21T11:30:00Z' } }), rows = (...ids: string[]) => ({ timezone: 'Asia/Kolkata', students: [kid], enrolments: [], teach: null, classes: ids.map(one) });
let host: HTMLElement, root: Root, seenNow: ReviewWorld; const Probe = ({ ask }: { ask?: { sessionId: string; batchId: string } }) => { seenNow = useReview(ask); return null; };
const draw = async (id: string | null = 's1', ms = 0) => { await act(async () => { root.render(<Probe {...(id && { ask: { sessionId: id, batchId: 'b1' } })} />); }); await act(async () => { await new Promise(r => setTimeout(r, ms)); }); return seenNow; };
beforeEach(() => { Object.assign(box, { online: true, rows: null, failed: false, home: null, days: null, memoryFailed: false, lesson: false }); host = document.body.appendChild(document.createElement('div')); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });

it.each(['s1', null])('no connection: the class and its children come from Home, and nothing else is waited for (class asked: %s)', async id => { box.online = false; box.home = rows('s1'); const w = await draw(id, 700); expect(w).toMatchObject({ about: { session: 's1' }, ready: true, failed: false }); expect(w.memory.failed).toBe(true); expect(w.facts.children).toEqual([kid]); });
it('the phone does not say that it is offline, the read just fails: the same', async () => { box.failed = true; box.home = rows('s1'); expect((await draw()).about?.session).toBe('s1'); });
it('Home knows nothing: it cannot be read, which is not the same as "no class"', async () => { box.online = false; expect(await draw('s1', 700)).toMatchObject({ about: undefined, failed: true }); expect(await draw(null)).toMatchObject({ about: undefined, failed: true }); });
it('a class Home does not hold is not said to be gone', async () => { box.online = false; box.home = rows('s1'); expect(await draw('older', 700)).toMatchObject({ about: undefined, failed: true }); });
it('the connection returns: the class stays the whole time, and the server’s answer takes over', async () => { box.online = false; box.home = rows('s1'); await draw('s1', 700); box.online = true; expect((await draw()).about?.session).toBe('s1'); box.rows = rows('s1', 's2'); box.days = []; box.lesson = true; expect(await draw()).toMatchObject({ about: { session: 's1' }, ready: true, failed: false }); expect(seenNow.memory.failed).toBe(false); });
it('with a connection it waits for all of it, and a class that is not there is gone', async () => { box.rows = rows('s1'); expect(await draw('s1', 700)).toMatchObject({ about: { session: 's1' }, ready: false }); expect(seenNow.memory.failed).toBe(false); box.days = []; expect((await draw('older')).about).toBeNull(); });
it.each([['running', { running: true, begun: true, over: false }], ['over', {}]])('opened without a class: the coach’s own, never one another coach teaches (%s, QA-DEF-15085)', async (_, more) => { box.days = []; box.rows = { ...rows(), classes: [{ ...one('theirs'), others: true, ...more }, one('mine')] }; expect((await draw(null)).about?.session).toBe('mine'); });
it('opened without a class while it is not known who else teaches here: it asks to try again and does not say that there is none (P413, B1)', async () => {
  box.days = []; box.rows = { ...rows(), classes: [{ ...one('maybe'), others: true }] }; expect(await draw(null)).toMatchObject({ about: undefined, failed: true, none: null });
  box.rows = { ...rows(), classes: [one('maybe')], theirs: [] }; expect(await draw(null)).toMatchObject({ about: { session: 'maybe' }, failed: false });
  box.rows = { ...rows(), classes: [{ ...one('hers'), others: true }], theirs: ['b1'] }; expect(await draw(null)).toMatchObject({ about: null, failed: false }); // known: it is another coach's
  box.rows = rows(); expect(await draw(null)).toMatchObject({ about: null, failed: false }); // no class at all needs no staff list
});
