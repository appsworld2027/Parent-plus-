// @vitest-environment happy-dom
// FB18 lane A: shared SmallBackButton. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SmallBackButton } from '../../src/ui/SmallBackButton';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const click = async (el: Element) => { await act(async () => { el.dispatchEvent(new MouseEvent('click', { bubbles: true })); }); };

describe('SmallBackButton', () => {
  it('has the accessible label Back by default and calls onPress', async () => {
    const onPress = vi.fn();
    await act(async () => { root.render(<SmallBackButton onPress={onPress} />); });
    const b = host.querySelector('[aria-label="Back"]')!;
    expect(b).not.toBeNull();
    await click(b);
    expect(onPress).toHaveBeenCalledTimes(1);
  });
  it('accepts a custom label and keeps a 44 px target', async () => {
    await act(async () => { root.render(<SmallBackButton onPress={() => {}} label="Back to setup" />); });
    const el = host.querySelector('[aria-label="Back to setup"]') as HTMLElement;
    expect(el).not.toBeNull();
    expect(getComputedStyle(el).width).toBe('44px');
  });
});
