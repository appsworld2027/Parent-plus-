// @vitest-environment happy-dom
// QA-DEF-1101: what a person sees while a part of the app is on its way, and when it does not come.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { later, PATIENCE_MS } from '../../src/start/Later';
import { part } from '../../src/start/part';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLElement, root: Root, online = true;
beforeEach(() => { online = true; Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online }); host = document.createElement('div'); document.body.append(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.useRealTimers(); });
const Meanwhile = ({ screen, retry }: { screen: { name: string }; retry?: () => void }) => retry ? <button onClick={retry}>Try again</button> : <p>on its way for {screen.name}</p>;
const Screen = ({ name }: { name: string }) => <p>screen of {name}</p>;
const show = (S: React.ComponentType<{ name: string }>) => act(async () => { root.render(<S name="Asha" />); });

it('waits, then shows the screen with what it was given; a second time it stands there at once', async () => {
  let come!: () => void; const p = part('p', () => new Promise<{ Screen: typeof Screen }>(r => { come = () => r({ Screen }); })), S = later(p, m => m.Screen, Meanwhile);
  await show(S); expect(host.textContent).toBe('on its way for Asha'); await act(async () => come()); expect(host.textContent).toBe('screen of Asha');
  act(() => root.unmount()); root = createRoot(host); act(() => { root.render(<S name="Asha" />); }); expect(host.textContent).toBe('screen of Asha');
});
it('a part that could not come says so and offers Try again', async () => {
  const get = vi.fn<() => Promise<{ Screen: typeof Screen }>>().mockRejectedValueOnce(new Error('line dropped')).mockResolvedValue({ Screen }), S = later(part('p', get), m => m.Screen, Meanwhile);
  await show(S); expect(host.textContent).toBe('Try again'); await act(async () => { host.querySelector('button')!.click(); }); expect(host.textContent).toBe('screen of Asha');
});
it('is asked for again by itself when the connection returns', async () => {
  const get = vi.fn<() => Promise<{ Screen: typeof Screen }>>().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ Screen }), S = later(part('p', get), m => m.Screen, Meanwhile);
  online = false; await show(S); expect(host.textContent).toBe('Try again'); await act(async () => { online = true; window.dispatchEvent(new Event('online')); }); expect(host.textContent).toBe('screen of Asha');
});
it('a line that hangs does not keep anybody waiting without a word, and the screen still opens when it comes', async () => {
  vi.useFakeTimers(); let come!: () => void; const S = later(part('p', () => new Promise<{ Screen: typeof Screen }>(r => { come = () => r({ Screen }); })), m => m.Screen, Meanwhile);
  await show(S); await act(async () => { vi.advanceTimersByTime(PATIENCE_MS); }); expect(host.textContent).toBe('Try again'); await act(async () => come()); expect(host.textContent).toBe('screen of Asha');
});
it('a "not there" that the browser has kept is asked for afresh on the tap, file by file', async () => {
  const kept = new Set(['/_expo/a.js', '/_expo/b.js']), asked = vi.fn(async (url: string, how: RequestInit) => { if (how.cache === 'reload') kept.delete(url); return new Response('', { status: 200 }); }); vi.stubGlobal('fetch', asked);
  try {
    const S = later(part('p', async () => { for (const url of kept) throw Object.assign(new Error('missing'), { request: url }); return { Screen }; }), m => m.Screen, Meanwhile); await show(S); expect(host.textContent).toBe('Try again'); expect(asked).not.toHaveBeenCalled();
    await act(async () => { host.querySelector('button')!.click(); }); await act(async () => { await new Promise(r => setTimeout(r, 0)); }); expect(host.textContent).toBe('screen of Asha');
  } finally { vi.unstubAllGlobals(); }
});
it('after a new version: the tap opens the app again, and nothing does so without a tap', async () => {
  const reload = vi.fn(); vi.stubGlobal('location', { ...globalThis.location, reload }); const script = document.createElement('script'); script.type = 'text/plain'; script.setAttribute('src', '/_expo/static/js/web/index-old.js'); document.head.append(script);
  vi.stubGlobal('fetch', vi.fn(async () => new Response('<script src="/_expo/static/js/web/index-new.js"></script>')));
  try {
    const S = later(part('p', async () => { throw new Error('gone'); }), m => (m as any).Screen, Meanwhile); await show(S); expect(host.textContent).toBe('Try again'); expect(reload).not.toHaveBeenCalled();
    await act(async () => { host.querySelector('button')!.click(); }); await act(async () => { await new Promise(r => setTimeout(r, 0)); }); expect(reload).toHaveBeenCalledTimes(1);
  } finally { script.remove(); vi.unstubAllGlobals(); }
});
it('the parent’s workspace is fetched while the parent is still signing in', async () => {
  vi.doMock('../../src/auth/client', () => ({ supabase: null })); const { PARENT_HOME } = await import('../../src/start/parts'), load = vi.spyOn(PARENT_HOME, 'load').mockResolvedValue({} as never), { default: ParentStart } = await import('../../src/parent/ParentStart');
  await act(async () => { root.render(<ParentStart />); }); expect(load).toHaveBeenCalled(); expect(host.querySelector('input[autocomplete="email"]')).toBeTruthy(); load.mockRestore();
}, 60_000);
