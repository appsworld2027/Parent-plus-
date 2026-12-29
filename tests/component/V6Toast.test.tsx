// @vitest-environment happy-dom
// V6-ACT-02: a short confirmation lies over the screen for 2.3 s and is announced; a failure stays until dismissed.
import React, { act, useEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaInsetsContext: R.createContext(null) }; }); // the kit reads the phone's safe area
import { ActionFeedback, FeedbackProvider, useFeedback, useFeedbackMessage } from '../../src/ui/ActionFeedback';
import { Toast } from '../../src/ui/v6/Toast';

vi.mock('react-native-safe-area-context', async () => { const R = await import('react'); return { SafeAreaInsetsContext: R.createContext(null) }; });
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { vi.useFakeTimers(); host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); vi.useRealTimers(); });

function Say({ kind, text }: { kind: 'success' | 'error'; text: string }) {
  const [, say] = useFeedbackMessage(kind, kind === 'error' ? 'Profile not saved' : 'Saved');
  useEffect(() => { say(text); }, [say, text]);
  return null;
}
const show = (kind: 'success' | 'error', text: string) => act(async () => { root.render(<FeedbackProvider><Say kind={kind} text={text} /><Toast /></FeedbackProvider>); });
const card = () => host.querySelector('[data-testid="v6-toast"]') as HTMLElement | null;
const wait = (ms: number) => act(async () => { vi.advanceTimersByTime(ms); });

describe('V6 toast', () => {
  it('lies over the screen, announced politely, and leaves after 2.3 seconds', async () => {
    await show('success', 'Your profile is saved.');
    expect(card()!.textContent).toBe('Your profile is saved.');
    expect(getComputedStyle(card()!.parentElement!).position).toBe('absolute');
    expect(host.querySelector('[role="status"]')!.textContent).toBe('Your profile is saved.');
    await wait(2200); expect(card()).not.toBeNull();
    await wait(200); expect(card()).toBeNull();
  });
  it('keeps a failure, with its title, until the coach dismisses it', async () => {
    await show('error', 'Try again.');
    await wait(60_000);
    expect(host.querySelector('[role="alert"]')!.textContent).toBe('Profile not savedTry again.');
    await act(async () => { (host.querySelector('[aria-label="Dismiss notification"]') as HTMLElement).click(); });
    expect(card()).toBeNull();
  });
});
// The older message and the new one have the same source ('v6' for every V6 screen), and the older one's time is over after the new one was asked for and before it is drawn.
describe('a new message that comes as an older one ends (QA-DEF-15076)', () => {
  let say: ReturnType<typeof useFeedback>['show'];
  const Hold = () => { say = useFeedback().show; return null; };
  const v6 = (message: string) => ({ kind: 'success' as const, title: '', message, source: 'v6', autoDismissMs: 2300 });
  for (const [name, View, seen] of [['the V6 toast', Toast, card], ['the earlier app’s notice', ActionFeedback, () => host.querySelector('[data-testid="action-feedback"]')]] as const) for (const words of ['Saved', 'Not changed. Try again.', 'Added to your page: Beginners'])
    it(`${name}: “${words}” stays its full time, then leaves`, async () => {
      await act(async () => { root.render(<FeedbackProvider><Hold /><View /></FeedbackProvider>); });
      await act(async () => { say(v6('Added to your page: Beginners')); });
      await wait(2299); expect(seen()!.textContent).toBe('Added to your page: Beginners');
      await act(async () => { say(v6(words)); vi.advanceTimersByTime(1); });
      expect(seen()?.textContent).toBe(words);
      await wait(2200); expect(seen()?.textContent).toBe(words);
      await wait(200); expect(seen()).toBeNull();
    });
});
