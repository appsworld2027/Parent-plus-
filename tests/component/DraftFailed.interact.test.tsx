// @vitest-environment happy-dom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { DraftFailed } from '../../src/voice/DraftFailed';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const flush = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await flush(); };
const mount = async (p: any) => { await act(async () => { root.render(<DraftFailed noteId="n1" message="The draft could not be made. Your recording is kept. Try again." {...p} />); }); await flush(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('failed draft is never a dead end (G2 fix 3)', () => {
  it('DF-01 offers Try again and Delete recording and shows the message', async () => {
    await mount({ onRetry: vi.fn(), onDiscarded: vi.fn(), discard: vi.fn() });
    expect(host.textContent).toContain('Your recording is kept'); expect(el('Try making the draft again')).not.toBeNull(); expect(el('Delete this recording')).not.toBeNull();
  });
  it('DF-02 Try again asks the parent screen to request the draft for the same note', async () => {
    const onRetry = vi.fn(); await mount({ onRetry, onDiscarded: vi.fn(), discard: vi.fn() });
    await click('Try making the draft again'); expect(onRetry).toHaveBeenCalledWith('n1');
  });
  it('DF-03 Delete removes the recording on the server and then tells the screen', async () => {
    const discard = vi.fn(async () => {}); const onDiscarded = vi.fn(); await mount({ onRetry: vi.fn(), onDiscarded, discard });
    await click('Delete this recording'); expect(discard).toHaveBeenCalledWith('n1'); expect(onDiscarded).toHaveBeenCalled();
  });
  it('DF-04 if delete fails the recording stays, the tutor is told, and they can try again', async () => {
    const discard = vi.fn().mockRejectedValueOnce(new Error('Could not discard the recording. Try again.')).mockResolvedValueOnce(undefined); const onDiscarded = vi.fn();
    await mount({ onRetry: vi.fn(), onDiscarded, discard });
    await click('Delete this recording'); expect(onDiscarded).not.toHaveBeenCalled(); expect(host.textContent).toContain('Could not discard the recording');
    await click('Delete this recording'); expect(onDiscarded).toHaveBeenCalledTimes(1);
  });
});
