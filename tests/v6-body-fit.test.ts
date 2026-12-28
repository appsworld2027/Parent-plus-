// When a main button moves into the fixed bar, how high a list inside a screen is, and when spacing gets closer (V6.5: V6-R-73, 02-DESIGN-SPEC section 11).
import { describe, expect, it } from 'vitest';
import { Calm, START_FIT, fit, type Measured } from '../src/ui/v6/fit';

const BAR = 31; // 11 above and 20 below the button
/** A screen of 700 points with 500 of words above a button of 43 and 22 below it, drawn as `state` says. */
const drawn = (state: { docked: boolean; tight: boolean; list: number | null }, words: number, { area = 700, list, saved = 0 }: { area?: number; list?: { natural: number; min: number; fill?: boolean }; saved?: number } = {}): Measured => {
  const own = list ? state.list ?? list.natural : 0, above = words - (state.tight ? saved : 0) + own;
  return { area, content: above + 10 + (state.docked ? 0 : 43) + 22, action: { y: above + 10, height: 43 }, bar: 43 + BAR, list: list && { own, fill: false, ...list } };
};
const settle = (words: number, more: Parameters<typeof drawn>[2] = {}) => { let s = START_FIT; for (let i = 0; i < 8; i++) { const next = fit(s, drawn(s, words, more)); if (JSON.stringify(next) === JSON.stringify(s)) return { ...s, rounds: i }; s = next; } throw new Error('never settles'); };

describe('the main button', () => {
  it('stays in its place while it is in sight', () => { expect(settle(500)).toMatchObject({ docked: false, tight: false }); });
  it('stays when its last point is the last point of the screen, and moves when one more is missing', () => {
    expect(settle(647).docked).toBe(false); expect(settle(649).docked).toBe(true);
  });
  it('comes back when the screen has room again', () => { const s = fit(START_FIT, drawn(START_FIT, 900)); expect(s.docked).toBe(true); expect(fit(s, drawn(s, 400)).docked).toBe(false); });
  it('stays in the flow when the bar would leave less than 96 points for the screen (keyboard on a small phone)', () => { expect(settle(500, { area: 160 }).docked).toBe(false); expect(settle(500, { area: 171 }).docked).toBe(true); });
  it('nothing is decided before the screen has a height', () => { expect(fit(START_FIT, { area: 0, content: 0, bar: 0 })).toEqual(START_FIT); });
});
describe('closer spacing', () => {
  it('only when the screen would scroll, and it can save the button from the bar', () => { expect(settle(660, { saved: 40 })).toMatchObject({ tight: true, docked: false }); });
  it('stays while the screen would scroll without it: no flicker', () => { expect(settle(700, { saved: 60 }).tight).toBe(true); });
  it('goes when the screen has become short', () => { let s = settle(700, { saved: 60 }) as typeof START_FIT; s = fit(s, drawn(s, 300, { saved: 60 })); expect(s.tight).toBe(false); });
});
describe('a list that scrolls inside itself', () => {
  it('is as high as its rows while they fit', () => { expect(settle(300, { list: { natural: 200, min: 104 } })).toMatchObject({ list: 200, docked: false, tight: false }); });
  it('takes what is left when the screen is full, so the button stays where it is', () => { expect(settle(300, { list: { natural: 900, min: 104 } })).toMatchObject({ list: 700 - 300 - 53 - 22, docked: false, tight: false }); });
  it('never gets smaller than its least height; then the button moves into the bar', () => { expect(settle(600, { list: { natural: 900, min: 104 } })).toMatchObject({ list: 104, docked: true }); });
  it('that is shorter than its least height keeps its own', () => { expect(settle(300, { list: { natural: 60, min: 104 } })).toMatchObject({ list: 60 }); });
  it('fills the free space when it is asked to', () => { expect(settle(200, { list: { natural: 250, min: 290, fill: true } })).toMatchObject({ list: 700 - 200 - 75, docked: false }); });
});
describe('closer spacing and words that arrive late', () => {
  it('a line that arrives by itself never moves what stands above it: the spacing stays until the coach does something', () => {
    const open = { ...START_FIT }, late = drawn(open, 690, { saved: 60 }); expect(fit(open, late).tight).toBe(true); expect(fit(open, late, false).tight).toBe(false);
    const was = fit(open, late), tight = fit(was, drawn(was, 690, { saved: 60 })); expect(fit(tight, drawn(tight, 300, { saved: 60 }), false).tight).toBe(true); expect(fit(tight, drawn(tight, 300, { saved: 60 }), true).tight).toBe(false); });
});
describe('a button that would go to and fro for ever', () => {
  it('stays in the bar the second time, until the screen changes', () => { const c = new Calm();
    expect(c.keep(false, true, '600 620', 0)).toBe(true); expect(c.keep(true, false, '600 560', 5)).toBe(false); expect(c.keep(false, true, '600 620', 10)).toBe(true);
    expect(c.keep(true, false, '600 560', 15)).toBe(true); expect(c.keep(true, false, '600 560', 900)).toBe(true); expect(c.keep(true, false, '600 300', 901)).toBe(false); });
  it('other sizes, or a later time, are ordinary changes', () => { const c = new Calm();
    c.keep(false, true, '600 620', 0); c.keep(true, false, '600 560', 5); c.keep(false, true, '600 700', 10); expect(c.keep(true, false, '600 560', 15)).toBe(false);
    c.keep(false, true, '600 620', 2000); c.keep(true, false, '600 560', 2005); c.keep(false, true, '600 620', 4000); expect(c.keep(true, false, '600 560', 4005)).toBe(false); });
});
it('V6.6: a main button that would end under Record goes into the bar, although it is still on the screen', () => {
  const m = (y: number, over?: number): Measured => ({ area: 600, content: 700, bar: 79, over, action: { y, height: 44 } });
  expect([fit(START_FIT, m(535, 20)).docked, fit(START_FIT, m(545, 20)).docked, fit(START_FIT, m(545)).docked]).toEqual([false, true, false]);
});
