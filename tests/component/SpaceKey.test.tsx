// @vitest-environment happy-dom
// Space on a drawn checkbox: once for each press, however long the key is held (QA-DEF-2203, review P267).
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { Pressable } from 'react-native';
import { expect, it, vi } from 'vitest';
import { spaceSelects } from '../../src/ui/spaceKey';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
it.each([[false, 1], [true, 0]])('disabled: %s', async (disabled, times) => {
  const select = vi.fn(), host = document.createElement('div'); document.body.appendChild(host); const root = createRoot(host);
  await act(async () => { root.render(<Pressable accessibilityRole="checkbox" {...spaceSelects(select, disabled)} />); });
  const press = (repeat: boolean) => { const e = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true, repeat }); act(() => { host.querySelector('[role=checkbox]')!.dispatchEvent(e); }); return e.defaultPrevented; };
  expect([press(false), press(true), press(true)], 'the page never scrolls').toEqual([true, true, true]); expect(select).toHaveBeenCalledTimes(times); await act(async () => { root.unmount(); }); host.remove();
});
