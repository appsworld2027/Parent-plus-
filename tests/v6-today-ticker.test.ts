// V6-R-17: the timer ticks every second, stops while the app is hidden, and is right at once when it comes back.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { startTicker } from '../src/v6/today/ticker';
import { countdown } from '../src/v6/today/model';

beforeEach(() => { vi.useFakeTimers(); vi.setSystemTime(new Date('2026-12-23T18:29:58.400Z')); });
afterEach(() => vi.useRealTimers());
function hidden() { let on = true; const listeners = new Set<(v: boolean) => void>(); return { visible: () => on, watch: (f: (v: boolean) => void) => { listeners.add(f); return () => { listeners.delete(f); }; }, set: (v: boolean) => { on = v; listeners.forEach(f => f(v)); }, listeners }; }

test('ticks on each new second, across midnight in India', () => {
  const seen: string[] = [], end = Date.parse('2026-12-23T19:30:00Z');
  const stop = startTicker(now => seen.push(countdown(end - now)), hidden());
  vi.advanceTimersByTime(3000); stop();
  expect(seen).toEqual(['1 h 00 m 02 s', '1 h 00 m 01 s', '1 h 00 m 00 s', '0 h 59 m 59 s']);
});
test('a hidden app does not tick, and shows the true time the moment it returns', () => {
  const page = hidden(), seen: number[] = [];
  const stop = startTicker(now => seen.push(now), page);
  page.set(false); seen.length = 0; vi.advanceTimersByTime(60_000); expect(seen).toEqual([]); expect(vi.getTimerCount()).toBe(0);
  page.set(true); expect(seen).toEqual([Date.now()]); stop();
});
test('stopping leaves no timer and no listener', () => {
  const page = hidden(); startTicker(() => undefined, page)();
  expect(vi.getTimerCount()).toBe(0); expect(page.listeners.size).toBe(0);
});
