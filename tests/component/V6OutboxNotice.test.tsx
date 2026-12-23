// @vitest-environment happy-dom
// V6-R-33: V6's sentence "Changes are saved on this phone and sync later" shows only while it is true, and a refusal is said plainly.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const box = vi.hoisted(() => ({ now: { waiting: 0, stuck: false, refused: [] as { id: string; kind: string; key: string; academy: string; refused: string }[], kept: {} }, perTab: false, online: true, go: [] as unknown[], shell: { route: 'today', params: {} as Record<string, string> } }));
vi.mock('../../src/v6/outbox/live', () => ({ get perTab() { return box.perTab; }, outbox: { subscribe: () => () => {}, state: () => box.now } }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a1' } }) }));
vi.mock('../../src/ui/useOnline', () => ({ useOnline: () => box.online }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/v6/shell/context', () => ({ useShell: () => ({ ...box.shell, go: (...a: unknown[]) => box.go.push(a) }) }));
import { LookPreview } from '../../src/ui/v6/look';
import { OutboxNotice } from '../../src/v6/outbox/Notice';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { box.now = { waiting: 0, stuck: false, refused: [], kept: {} }; box.perTab = false; box.go = []; box.online = true; box.shell = { route: 'today', params: {} }; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const shown = async () => { await act(async () => { root.render(<LookPreview><OutboxNotice /></LookPreview>); }); return host.textContent; };
const PROMISE = '📡 You’re offline. Changes are saved on this phone and sync later.';

it('online with nothing waiting: nothing', async () => { expect(await shown()).toBe(''); });
it('offline with nothing waiting: offline, without a promise', async () => { box.online = false; expect(await shown()).toBe('📡 You’re offline.'); });
it('offline with something waiting: V6’s sentence', async () => { box.online = false; box.now.waiting = 1; expect(await shown()).toBe(PROMISE); });
it('a phone that cannot say it is offline: the sentence as soon as a try got no answer, not while the first is on its way', async () => { box.now.waiting = 1; expect(await shown()).toBe(''); act(() => root.unmount()); root = createRoot(host); box.now = { ...box.now, stuck: true }; expect(await shown()).toBe(PROMISE); });
it('a refusal says why and opens that class; it is not said on the class’s own attendance screen', async () => {
  box.now.refused = [{ id: 'i1', kind: 'attendance', key: 's1', academy: 'a1', refused: '42501' }]; const words = await shown(); expect(words).toContain('Attendance was not saved');
  await act(async () => { ([...host.querySelectorAll('[role=button]')].find(b => b.textContent === 'Open attendance') as HTMLElement).click(); }); expect(box.go).toEqual([['attendance', { session: 's1' }]]);
  act(() => root.unmount()); root = createRoot(host); box.shell = { route: 'attendance', params: { session: 's1' } }; expect(await shown()).toBe('');
});
it('where closing the page loses it: says to keep the page open, and never "saved on this phone"', async () => { box.perTab = true; box.online = false; box.now.waiting = 1; expect(await shown()).toBe('📡 You’re offline. Keep this page open: your changes are saved when you’re online again.'); });
it('a refusal in another academy is not offered here', async () => { box.now.refused = [{ id: 'i1', kind: 'attendance', key: 's1', academy: 'a2', refused: '42501' }]; expect(await shown()).toBe(''); });
