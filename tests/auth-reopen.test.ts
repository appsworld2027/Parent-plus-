// S5-A4-09: another coach signed in beside this window, so the page opens again as them (src/auth/reopen.ts), also while the first coach's sheets take their steps back in the browser (src/ui/v6/backStack.ts).
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { reopen } from '../src/auth/reopen';
import { createBack } from '../src/ui/v6/backStack';

/** The browser as its own log showed it (30 Dec 2026): a step back stops an opening under way, and an opening asked for before that step is finished, `popstate` included, is dropped without a word. */
function page() {
  const heard: ((e: { state: unknown }) => void)[] = [], entries: unknown[] = [null]; let at = 0, stepping = false, loading: ReturnType<typeof setTimeout> | undefined;
  const p = { opened: 0, asked: 0, /** How long the page takes to come. */ takes: 20, get at() { return at; }, get stepping() { return stepping; },
    reload: () => { p.asked++; if (stepping || p.opened) return; clearTimeout(loading); loading = setTimeout(() => { p.opened++; heard.length = 0; }, p.takes); },
    go: (by: number) => { if (at + by < 0) return; clearTimeout(loading); stepping = true; setTimeout(() => { at += by; [...heard].forEach(f => f({ state: entries[at] })); stepping = false; }, 5); },
    listen: (name: string, f: (e: { state: unknown }) => void) => { if (name === 'popstate') heard.push(f); } };
  const back = createBack({ state: () => entries[at], push: s => { entries.splice(at + 1); entries.push(s); at++; }, go: p.go, listen: f => p.listen('popstate', e => f(e.state)) });
  vi.stubGlobal('location', { reload: p.reload }); vi.stubGlobal('addEventListener', p.listen); return { p, back };
}
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

it('nothing was open, so no step back ever comes: it opens again at once, asked for once', () => { const { p } = page(); reopen(); vi.advanceTimersByTime(1_000); expect([p.opened, p.asked]).toEqual([1, 1]); });
it('a sheet closes with its coach, and its step back stops the opening: it opens again all the same', () => {
  const { p, back } = page(), sheet = back.add(2, () => undefined); vi.advanceTimersByTime(1); expect(p.at).toBe(1);
  reopen(); sheet.remove(); vi.advanceTimersByTime(1_000); expect([p.at, p.opened]).toEqual([0, 1]);
});
it('several sheets close one after the other, each with a step of its own: it opens once, after the last, and does not go on asking', () => {
  const { p, back } = page(), sheets = [0, 1, 2].map(level => back.add(level, () => undefined)); vi.advanceTimersByTime(1); expect(p.at).toBe(3);
  reopen(); sheets.reverse().forEach((s, i) => setTimeout(() => s.remove(), i * 8)); vi.advanceTimersByTime(1_000); expect([p.at, p.opened]).toEqual([0, 1]); expect(p.asked).toBeLessThanOrEqual(1 + 3);
});
it('a step back was already under way, for a sheet the coach had just closed: the opening is not lost with it', () => {
  const { p, back } = page(), sheet = back.add(2, () => undefined); vi.advanceTimersByTime(1); sheet.remove(); vi.advanceTimersByTime(1); expect(p.stepping).toBe(true);
  reopen(); vi.advanceTimersByTime(1_000); expect(p.opened).toBe(1);
});
