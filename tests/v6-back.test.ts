// What Back closes now (src/ui/v6/backStack.ts): the browser's history follows the open layers, one entry each, so Back never leaves the app while something is behind.
import { describe, expect, it } from 'vitest';
import { createBack, type Browser } from '../src/ui/v6/backStack';

/** A browser's history as far as Back needs it: traversals arrive later, as popstate. `left`: Back went past the app. */
function browser(kept = 0) {
  const entries: unknown[] = [null, ...Array.from({ length: kept }, (_, i) => ({ v6: i + 1 }))]; let at = kept, left = false, heard: (state: unknown) => void = () => undefined;
  const travel = (by: number) => queueMicrotask(() => { if (at + by < 0) { left = true; return; } if (at + by >= entries.length) return; at += by; heard(entries[at]); });
  const b: Browser = { state: () => entries[at], push: s => { entries.splice(at + 1); entries.push(s); at++; }, go: travel, listen: f => { heard = f; } };
  return { b, user: travel, get at() { return at; }, get left() { return left; }, get length() { return entries.length; } };
}
const settle = async () => { for (let i = 0; i < 6; i++) await new Promise(r => setTimeout(r)); };
const make = (kept = 0) => { const h = browser(kept), back = createBack(h.b); return { h, back }; };

describe('what Back closes', () => {
  it('with nothing open Back is the browser’s own', async () => { const { h, back } = make(); await settle(); expect(h.length).toBe(1); expect(back.press()).toBe(false); h.user(-1); await settle(); expect(h.left).toBe(true); });
  it('closes the sheet first, then the step, then the screen, whatever order they arrived in', async () => {
    const { h, back } = make(), log: string[] = [];
    const sheet = back.add(2, () => { log.push('sheet'); sheet.remove(); }), step = back.add(1, () => { log.push('step'); step.remove(); }), screen = back.add(0, () => { log.push('screen'); screen.remove(); });
    await settle(); expect(h.at).toBe(3);
    for (let i = 0; i < 3; i++) { h.user(-1); await settle(); }
    expect(log).toEqual(['sheet', 'step', 'screen']); expect(h.at).toBe(0); expect(h.left).toBe(false);
    h.user(-1); await settle(); expect(h.left).toBe(true);
  });
  it('a layer that refuses (being saved, or asking first) keeps Back inside the app', async () => { const { h, back } = make(); let asked = 0; back.add(0, () => { asked++; }); await settle(); for (let i = 0; i < 3; i++) { h.user(-1); await settle(); } expect(asked).toBe(3); expect(h.at).toBe(1); expect(h.left).toBe(false); });
  it('closed with its own button: the browser forgets it too, so the next Back is not an empty press', async () => { const { h, back } = make(); const a = back.add(0, () => a.remove()); await settle(); expect(h.at).toBe(1); a.remove(); await settle(); expect(h.at).toBe(0); });
  it('the shell counts every screen behind; going home drops them all', async () => {
    const { h, back } = make(); let n = 3; const pop = () => { n--; shell.set(pop, n); }, shell = back.add(0, pop, n); await settle(); expect(h.at).toBe(3);
    h.user(-1); await settle(); expect([n, h.at]).toEqual([2, 2]); shell.set(pop, 0); await settle(); expect(h.at).toBe(0); expect(back.press()).toBe(false);
  });
  it('a title whose Back is the shell’s own is not a second step', async () => { const { h, back } = make(), go = () => undefined; back.add(0, go); back.add(1, go); await settle(); expect(h.at).toBe(1); });
  it('one screen replaced by another in the same moment leaves the history alone', async () => { const { h, back } = make(); const a = back.add(1, () => undefined); await settle(); a.remove(); back.add(1, () => undefined); await settle(); expect([h.at, h.length]).toEqual([1, 2]); });
  it('Forward opens nothing and Back still works after it', async () => { const { h, back } = make(); let n = 2; const pop = () => { n--; s.set(pop, n); }, s = back.add(0, pop, n); await settle(); h.user(-1); await settle(); h.user(1); await settle(); expect([n, h.at]).toEqual([1, 1]); h.user(-1); await settle(); expect([n, h.at, h.left]).toEqual([0, 0, false]); });
  it('a reload starts at the first screen: entries kept from before are given back', async () => { const { h } = make(3); await settle(); expect(h.at).toBe(0); });
  it('while the app opens again its entries wait, and a Back pressed meanwhile is answered by the screen that comes (QA-DEF-13585)', async () => {
    const { h, back } = make(), log: string[] = []; const a = back.add(0, () => { log.push('old'); }), b = back.add(1, () => { log.push('old'); }); await settle(); expect(h.at).toBe(2);
    a.remove(); b.remove(); const opened = back.hold(); await settle(); expect(h.at).toBe(2); h.user(-1); await settle(); expect([h.left, log]).toEqual([false, []]);
    const step = back.add(1, () => { log.push('step'); step.remove(); }); back.add(0, () => { log.push('screen'); }); opened(); await settle(); expect(log).toEqual(['step']); expect([h.at, h.left]).toEqual([1, false]);
  });
  it('an opening app holds nobody: at the first start Back is the browser’s own, and pressed again it leaves', async () => {
    const first = make(); first.back.hold(); await settle(); expect(first.back.press()).toBe(false); first.h.user(-1); await settle(); expect(first.h.left).toBe(true);
    const { h, back } = make(), a = back.add(0, () => undefined); await settle(); a.remove(); const opened = back.hold(); h.user(-1); await settle(); expect(h.left).toBe(false); h.user(-1); await settle(); expect(h.left).toBe(true); opened();
  });
  it('nothing to close on the screen that comes: the Back is forgotten, not kept for later', async () => { const { h, back } = make(), a = back.add(0, () => undefined); await settle(); a.remove(); const opened = back.hold(); h.user(-1); await settle(); opened(); await settle(); let n = 0; back.add(0, () => { n++; }); await settle(); expect([n, h.at]).toEqual([0, 1]); });
  it('the phone’s Back waits for the opening app too, once', async () => { const back = createBack(null); let n = 0; const a = back.add(0, () => undefined); await settle(); a.remove(); const opened = back.hold(); await settle(); expect([back.press(), back.press()]).toEqual([true, false]); back.add(0, () => { n++; }); opened(); await settle(); expect(n).toBe(1); });
  it('the phone’s Back closes the same layer', () => { const back = createBack(null); const a = back.add(0, () => a.remove()); expect(back.press()).toBe(true); expect(back.press()).toBe(false); });
});
