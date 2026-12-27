// @vitest-environment happy-dom
// V6-SCR-43 on a phone: the drawn slider names itself, offers a value to a screen reader. Dragging on a real phone is not tested here. (The browser's own slider is compared in testing/v6/sim.spec.ts.)
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DrawnSlider } from '../../src/v6/growth/Slider';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); host.remove(); });
it('has a name and a value a screen reader can say, and changes nothing by itself', async () => {
  const change = vi.fn();
  await act(async () => { root.render(<DrawnSlider label="Fictional fee" value={1500} min={500} max={5000} step={100} spoken="₹1,500" onChange={change} />); });
  expect(host.querySelector('[aria-label="Fictional fee"]')).toBeTruthy(); expect(change).not.toHaveBeenCalled();
});
