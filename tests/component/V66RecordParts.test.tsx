// @vitest-environment happy-dom
// V6.6, the pieces both sheets share (src/v6/record/parts.tsx): a video and a sound never play at the same time (P357).
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaInsetsContext: R.createContext(null) }; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { FilmBox, SoundBar } from '../../src/v6/record/parts';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
afterEach(() => { vi.restoreAllMocks(); vi.unstubAllGlobals(); document.body.innerHTML = ''; });
it('a sound stops the video, and the video stops the sound', async () => {
  const on = new Set<HTMLMediaElement>(), all: HTMLMediaElement[] = [], state = { get(this: HTMLMediaElement) { return !on.has(this); }, configurable: true };
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) { on.add(this); this.dispatchEvent(new Event('play')); }); vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) { if (on.delete(this)) this.dispatchEvent(new Event('pause')); });
  Object.defineProperty(HTMLMediaElement.prototype, 'paused', state); vi.stubGlobal('Audio', function () { const a = document.createElement('audio'); all.push(a); return a; });
  const host = document.body.appendChild(document.createElement('div')), root = createRoot(host); await act(async () => root.render(<><FilmBox kind="video" uri="blob:v" seconds={5} onDiscard={() => undefined} again="Again" onAgain={() => undefined} /><SoundBar sound={new Blob(['s'], { type: 'audio/webm' })} seconds={5} /></>));
  const video = host.querySelector('video')!, press = (name: string) => act(async () => { host.querySelector<HTMLElement>(`[aria-label="${name}"]`)!.click(); }), playing = () => [on.has(video), on.has(all[0])];
  await press('Play video'); expect(playing()).toEqual([true, false]); await press('Play'); expect(playing()).toEqual([false, true]); await press('Play video'); expect(playing()).toEqual([true, false]); await act(async () => root.unmount());
});
