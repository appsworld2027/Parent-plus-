// @vitest-environment happy-dom
// QA-DEF-13747, 13749: a class photo or its error stands under the button that was tapped, and it goes when the permission is withdrawn. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { ClassMedia } from '../../src/parent/ClassMedia';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement, row: { data: unknown; error: unknown }, signed: { data: unknown; error: unknown }; const looked = vi.fn();
const client = { from: () => ({ select: () => ({ eq: (_c: string, id: string) => ({ maybeSingle: async () => { looked(id); return row; } }) }) }), storage: { from: () => ({ createSignedUrl: async () => signed }) } };
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); }, pass = async (ms: number) => { await act(async () => { await vi.advanceTimersByTimeAsync(ms); }); await tick(); };
const show = async (busy = false) => { await act(async () => { root.render(<ClassMedia ids={['m1', 'm2', 'm3']} busy={busy} client={client as never} />); }); await tick(); };
const buttons = () => [...host.querySelectorAll('[role=button]')] as HTMLElement[], tap = async (n: number) => { await act(async () => { buttons()[n - 1].click(); }); await tick(); }, pic = () => host.querySelector('img'), alert = () => host.querySelector('[role=alert]')?.textContent ?? '';
/** What stands between button n and the next one. */
const under = (n: number, what: Element | null) => !!what && !!(buttons()[n - 1].compareDocumentPosition(what) & 4) && (n === 3 || !!(buttons()[n].compareDocumentPosition(what) & 2));
beforeEach(() => { vi.useFakeTimers(); looked.mockClear(); row = { data: { object_path: 'a/s/m.png', kind: 'photo' }, error: null }; signed = { data: { signedUrl: 'https://example.test/x?token=1' }, error: null }; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); vi.useRealTimers(); });

it('the photo stands under the button that was tapped; another one takes its place under its own', async () => { await show(); await tap(1); expect(under(1, pic())).toBe(true); await tap(2); expect(host.querySelectorAll('img')).toHaveLength(1); expect(under(2, pic())).toBe(true); });
it('what went wrong stands there too, and a new tap takes it away', async () => {
  await show(); signed = { data: null, error: { code: '500' } }; await tap(1); expect(alert()).toMatch(/^This could not be confirmed\./); expect(under(1, host.querySelector('[role=alert]'))).toBe(true);
  row = { data: null, error: { code: '500' } }; await tap(2); expect(under(2, host.querySelector('[role=alert]'))).toBe(true); row = { data: { object_path: 'a', kind: 'photo' }, error: null }; signed = { data: { signedUrl: 'https://example.test/y' }, error: null }; await tap(2); expect(alert()).toBe(''); expect(pic()).toBeTruthy();
});
it('the permission is withdrawn while the photo is open: it goes within half a minute, and the parent reads why', async () => { await show(); await tap(1); row = { data: null, error: null }; await pass(30_000); expect(pic()).toBeNull(); expect(alert()).toBe('This photo is no longer shared with you.'); expect(under(1, host.querySelector('[role=alert]'))).toBe(true); });
it('back in the app: asks at once', async () => { await show(); await tap(1); row = { data: null, error: null }; await act(async () => { document.dispatchEvent(new Event('visibilitychange')); }); await tick(); expect(pic()).toBeNull(); });
it('no answer is no withdrawal: the photo stays; still allowed: it stays too, and is not loaded again', async () => { await show(); await tap(1); const src = pic()!.getAttribute('src'); row = { data: null, error: { message: 'Failed to fetch' } }; await pass(30_000); expect(pic()).toBeTruthy(); row = { data: { object_path: 'a', kind: 'photo' }, error: null }; await pass(90_000); expect(pic()!.getAttribute('src')).toBe(src); expect(alert()).toBe(''); });
it('nothing open: the server is not asked', async () => { await show(); await pass(120_000); expect(looked).not.toHaveBeenCalled(); });
it('not shared any more when it is tapped: says so, never that it could not be confirmed', async () => { await show(); row = { data: null, error: null }; await tap(3); expect(alert()).toBe('This photo or video is no longer shared with you.'); });
it('two quick taps ask once; while something is saved nothing opens', async () => { await show(); await act(async () => { buttons()[0].click(); buttons()[0].click(); }); await tick(); expect(looked).toHaveBeenCalledTimes(1); await show(true); await tap(2); expect(looked).toHaveBeenCalledTimes(1); });
