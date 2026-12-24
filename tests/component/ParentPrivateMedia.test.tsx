// @vitest-environment happy-dom
// QA-DEF-5505: a parent sees a class photo in place, over a link that lives ten seconds; one that ran out on a slow phone is replaced by a fresh one. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MEDIA_LINK_SECONDS, PrivateMedia } from '../../src/parent/PrivateMedia';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement, n = 0; const sign = vi.fn(async (_seconds: number) => `https://example.test/signed?token=${++n}`), failed = vi.fn();
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const show = async (kind: 'photo' | 'video' = 'photo', key = 'm1') => { await act(async () => { root.render(<PrivateMedia key={key} kind={kind} label="Class photo 1" sign={sign} onFailed={failed} />); }); await tick(); };
const pic = () => host.querySelector('img,video') as HTMLImageElement & HTMLVideoElement, breaks = async () => { await act(async () => { pic().dispatchEvent(new Event('error')); }); await tick(); };
beforeEach(() => { n = 0; sign.mockClear(); failed.mockClear(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); });

describe('a class photo in the parent app', () => {
  it('is shown in place, with its name, over a link of ten seconds, and there is no link to copy or open', async () => {
    await show(); expect(MEDIA_LINK_SECONDS).toBeLessThanOrEqual(10); expect(sign.mock.calls).toEqual([[MEDIA_LINK_SECONDS]]); expect(pic().tagName).toBe('IMG'); expect(pic().getAttribute('src')).toContain('token=1'); expect(pic().getAttribute('alt')).toBe('Class photo 1'); expect(host.querySelector('a')).toBeNull();
  });
  it('a link that ran out before the picture came is replaced by a fresh one; nothing is said', async () => { await show(); await breaks(); expect(pic().getAttribute('src')).toContain('token=2'); expect(failed).not.toHaveBeenCalled(); });
  it('it does not ask for ever: after three links that do not work it says so', async () => { await show(); for (let i = 0; i < 3; i++) if (pic()) await breaks(); expect(sign).toHaveBeenCalledTimes(3); expect(failed).toHaveBeenCalledTimes(1); expect(pic()).toBeNull(); });
  it('no link at all, as when the permission was withdrawn: says so at once', async () => { const no = Object.assign(new Error('x'), { code: '42501' }); sign.mockRejectedValueOnce(no); await show(); expect(failed).toHaveBeenCalledWith(no); expect(pic()).toBeNull(); });
  it('closed while the link is on its way: nothing is shown or said', async () => { let done!: (u: string) => void; sign.mockReturnValueOnce(new Promise<string>(r => { done = r; })); await show(); await act(async () => { root.render(null); }); done('https://example.test/late'); await tick(); expect(pic()).toBeNull(); expect(failed).not.toHaveBeenCalled(); });
  it('a video goes on where it was when its link ran out, however often that happens', async () => {
    await show('video'); expect(pic().tagName).toBe('VIDEO'); expect(pic().hasAttribute('controls')).toBe(true);
    for (let i = 2; i < 7; i++) { await act(async () => { pic().dispatchEvent(new Event('loadedmetadata')); }); pic().currentTime = i * 10; await breaks(); expect(pic().getAttribute('src')).toContain(`token=${i}`); await act(async () => { pic().dispatchEvent(new Event('loadedmetadata')); }); expect(pic().currentTime).toBe(i * 10); }
    expect(failed).not.toHaveBeenCalled();
  });
  const details = () => act(async () => { pic().dispatchEvent(new Event('loadedmetadata')); });
  it('a video whose details load but which cannot be played: three links, then the parent is told (P266)', async () => {
    for (const [key, where] of [['a', 0], ['b', 20.3]] as const) { sign.mockClear(); failed.mockClear(); await show('video', key); for (let i = 0; i < 50 && pic(); i++) { await details(); if (where) pic().currentTime = where + i / 1000; /* a browser rounds */ await breaks(); } expect(sign.mock.calls.length, key).toBeLessThanOrEqual(4); expect(failed).toHaveBeenCalledTimes(1); expect(pic()).toBeNull(); }
  });
  it('jumping back in a long video is no failure', async () => { await show('video'); for (const at of [90, 60, 45, 30, 10]) { await details(); pic().currentTime = at; await breaks(); } expect(failed).not.toHaveBeenCalled(); expect(pic()).toBeTruthy(); });
  it('a video that was playing goes on playing over the new link; one that was stopped stays stopped', async () => {
    const play = vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined); await show('video'); await details(); expect(play).not.toHaveBeenCalled(); let paused = false; Object.defineProperty(pic(), 'paused', { configurable: true, get: () => paused });
    pic().currentTime = 20; await breaks(); await details(); expect(play).toHaveBeenCalledTimes(1); paused = true; pic().currentTime = 40; await breaks(); await details(); expect(play).toHaveBeenCalledTimes(1); play.mockRestore();
  });
  it('the page is moved to a video once, not again when its link is replaced while the parent reads on (P267)', async () => {
    const shown = vi.fn(); await act(async () => { root.render(<PrivateMedia kind="video" label="Class video 1" sign={sign} onShown={shown} onFailed={failed} />); }); await tick(); await details(); expect(shown).toHaveBeenCalledTimes(1);
    for (const at of [20, 40]) { pic().currentTime = at; await breaks(); await details(); } expect(shown).toHaveBeenCalledTimes(1);
  });
});
