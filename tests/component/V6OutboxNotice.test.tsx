// @vitest-environment happy-dom
// V6-R-33: V6's sentence "Changes are saved on this phone and sync later" shows only while it is true, and a refusal is said plainly.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const box = vi.hoisted(() => ({ now: { waiting: 0, stuck: false, refused: [] as { id: string; kind: string; key: string; academy: string; refused: string; why?: string; data?: unknown }[], kept: {} }, told: [] as string[], perTab: false, online: true, go: [] as unknown[], shell: { route: 'today', params: {} as Record<string, string> } }));
vi.mock('../../src/v6/outbox/live', () => ({ get perTab() { return box.perTab; }, outbox: { drop: async (id: string) => { box.told.push(`drop ${id}`); }, told: async (id: string) => { box.told.push(id); }, subscribe: () => () => {}, state: () => box.now } }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a1' } }) }));
vi.mock('../../src/ui/useOnline', () => ({ useOnline: () => box.online, isOnline: () => box.online }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/v6/shell/context', () => ({ useShell: () => ({ ...box.shell, go: (...a: unknown[]) => box.go.push(a) }) }));
import { LookPreview } from '../../src/ui/v6/look';
import { ScreenFailed } from '../../src/ui/v6/states';
import { OutboxNotice } from '../../src/v6/outbox/Notice';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { box.now = { waiting: 0, stuck: false, refused: [], kept: {} }; box.perTab = false; box.told = []; box.go = []; box.online = true; box.shell = { route: 'today', params: {} }; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const shown = async () => { await act(async () => { root.render(<LookPreview><OutboxNotice /></LookPreview>); }); return host.textContent; };
const PROMISE = '📡 You’re offline. Changes are saved on this phone and sync later.';

it('online with nothing waiting: nothing', async () => { expect(await shown()).toBe(''); });
it('offline with nothing waiting: offline, without a promise', async () => { box.online = false; expect(await shown()).toBe('📡 You’re offline.'); });
it('offline with something waiting: V6’s sentence', async () => { box.online = false; box.now.waiting = 1; expect(await shown()).toBe(PROMISE); });
it('QA-DEF-13506: a try got no answer while the phone does not say it is offline: not saved yet, never "offline"; nothing while the first try is on its way', async () => { box.now.waiting = 1; expect(await shown()).toBe(''); act(() => root.unmount()); root = createRoot(host); box.now = { ...box.now, stuck: true }; expect(await shown()).toBe('⏳ Not saved yet. It’s kept on this phone and tried again by itself.');
  act(() => root.unmount()); root = createRoot(host); box.perTab = true; expect(await shown()).toBe('⏳ Not saved yet. Keep this page open: it’s tried again by itself.');
  act(() => root.unmount()); root = createRoot(host); box.shell = { route: 'review', params: {} }; expect(await shown()).toBe('⏳ An earlier change is not saved yet. Nothing goes to parents until you tap.'); });
it('a read got no answer while the phone does not say it is offline: says so, never "offline"', async () => { const { seen } = await import('../../src/v6/shell/seen'); await seen.read('k', async () => 1); await seen.read('k', async () => { throw new TypeError('Failed to fetch'); }); expect(await shown()).toBe('📡 No answer right now. This is what was there before.');
  act(() => root.unmount()); root = createRoot(host); await act(async () => { root.render(<LookPreview><ScreenFailed.Provider value={{ state: 'failed', tell: () => undefined }}><OutboxNotice /></ScreenFailed.Provider></LookPreview>); }); expect(host.textContent, 'a screen that could not load shows nothing from before').toBe(''); act(() => seen.forget()); });
it('a refusal says why and opens that class; it is not said on the class’s own attendance screen', async () => {
  box.now.refused = [{ id: 'r1', kind: 'review', key: 's1', academy: 'a1', refused: '40001', why: 'changed', data: { review: { session: 's1' }, shown: { batch: 'b1' } } }]; const review = await shown(); expect(review).toContain('Your class review was not saved'); expect(review).not.toContain('Attendance');
  box.now.refused = [{ id: 'i1', kind: 'attendance', key: 's1', academy: 'a1', refused: '42501' }]; const words = await shown(); expect(words).toContain('Attendance was not saved');
  await act(async () => { ([...host.querySelectorAll('[role=button]')].find(b => b.textContent === 'Open attendance') as HTMLElement).click(); }); expect(box.go).toEqual([['attendance', { session: 's1' }]]);
  act(() => root.unmount()); root = createRoot(host); box.shell = { route: 'attendance', params: { session: 's1' } }; expect(await shown()).toBe('');
});
it('never promises on a screen whose tap reaches a parent', async () => { box.online = false; box.now.waiting = 1; for (const route of ['review', 'cancel', 'fees', 'inbox']) { act(() => root.unmount()); root = createRoot(host); box.shell = { route, params: {} }; expect(await shown(), route).toBe('📡 You’re offline. Nothing goes to parents until you are online and tap again.'); } });
it('refused names lead back to the box; without names left it only says who adds students', async () => {
  const press = async (text: string) => { await act(async () => { ([...host.querySelectorAll('[role=button]')].find(b => b.textContent === text) as HTMLElement).click(); }); };
  box.now.refused = [{ id: 'i2', kind: 'students', key: 'k', academy: 'a1', refused: '22023', data: { kids: [{ id: 'k', name: 'Om' }], batch: 'b1' } }]; expect(await shown()).not.toContain('Om'); await press('See the names'); expect(box.go).toEqual([['addstudents', { batch: 'b1' }]]);
  act(() => root.unmount()); root = createRoot(host); box.now.refused = [{ id: 'i3', kind: 'students', key: 'k', academy: 'a1', refused: '42501', data: { kids: [], batch: null } }]; await shown(); await press('OK'); expect(box.told).toEqual(['drop i3']);
});
it('where closing the page loses it: says to keep the page open, and never "saved on this phone"', async () => { box.perTab = true; box.online = false; box.now.waiting = 1; expect(await shown()).toBe('📡 You’re offline. Keep this page open: your changes are saved when you’re online again.'); });
it('a refusal in another academy is not offered here', async () => { box.now.refused = [{ id: 'i1', kind: 'attendance', key: 's1', academy: 'a2', refused: '42501' }]; expect(await shown()).toBe(''); });
