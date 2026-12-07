// QA-DEF-502: a desktop sheet is anchored to the part of the phone frame that is inside the window,
// so its bottom (where Save sits) is never below the viewport on a short laptop screen.
import { describe, expect, it } from 'vitest';
import { clampToViewport } from '../src/ui/viewportClamp';

describe('clampToViewport (QA-DEF-502)', () => {
  it('cuts the phone rect at the window bottom (1280x800, phone 38..918)', () => {
    expect(clampToViewport({ left: 425, top: 38, width: 430, height: 880 }, 1280, 800)).toEqual({ left: 425, top: 38, width: 430, height: 762 });
  });
  it('cuts the part scrolled above the window top', () => {
    expect(clampToViewport({ left: 425, top: -100, width: 430, height: 880 }, 1280, 800)).toEqual({ left: 425, top: 0, width: 430, height: 780 });
  });
  it('leaves a phone that fits unchanged', () => {
    expect(clampToViewport({ left: 425, top: 40, width: 430, height: 880 }, 1280, 1000)).toEqual({ left: 425, top: 40, width: 430, height: 880 });
  });
  it('never returns a negative height', () => {
    expect(clampToViewport({ left: 0, top: 900, width: 430, height: 880 }, 1280, 800).height).toBe(0);
  });
});
