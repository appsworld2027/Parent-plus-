// @vitest-environment happy-dom
// S-30 (prototype v4): a plain note shows only its message in the feedback region; titled notices keep their title; Dismiss stays reachable.
import React, { act, useEffect } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { ActionFeedback, FeedbackProvider, useFeedbackMessage } from '../../src/ui/ActionFeedback';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

function Say({ text, title }: { text: string; title?: string }) {
  const [, say] = useFeedbackMessage('error', 'Fees need attention');
  useEffect(() => { say(text, title === undefined ? undefined : { title }); }, [say, text, title]);
  return null;
}
async function show(text: string, title?: string) {
  await act(async () => { root.render(<FeedbackProvider><Say text={text} title={title} /><ActionFeedback /></FeedbackProvider>); });
  return host.querySelector('[data-testid="action-feedback"]') as HTMLElement;
}
describe('ActionFeedback plain note', () => {
  it('an untitled error holds exactly its message and is still an alert with a Dismiss button nearby', async () => {
    const region = await show('A reason is required.', '');
    expect(region.textContent).toBe('A reason is required.');
    expect(region.getAttribute('role')).toBe('alert');
    expect(host.querySelector('[aria-label="Dismiss notification"]')).not.toBeNull();
  });
  it('a titled notice keeps its title and icon', async () => {
    const region = await show('Fees could not be loaded.');
    expect(region.textContent).toBe('! Fees need attentionFees could not be loaded.');
  });
});
