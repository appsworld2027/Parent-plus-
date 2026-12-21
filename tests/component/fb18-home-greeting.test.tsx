// @vitest-environment happy-dom
// FB18 B (D5): greeting small + coach name large, date + live clock, first home visit of the session only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { setHomeEditing } from '../../src/today/homeEditing';
import { HomeGreeting, greetingWord, homeClock, homeDate, resetGreetingSession } from '../../src/today/HomeGreeting';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const TZ = 'Asia/Kolkata';
const THU_9AM = new Date('2026-12-17T03:30:00Z'); // 09:00 IST
describe('home greeting helpers', () => {
  it('word follows the academy hour; date is "Thursday 17 December"; clock is HH:MM:SS in the academy zone', () => {
    expect(greetingWord(TZ, THU_9AM)).toBe('Good morning');
    expect(greetingWord(TZ, new Date('2026-12-17T09:00:00Z'))).toBe('Good afternoon'); // 14:30
    expect(greetingWord(TZ, new Date('2026-12-17T14:00:00Z'))).toBe('Good evening'); // 19:30
    expect(homeDate(TZ, THU_9AM)).toBe('Thursday 17 December');
    expect(homeClock(TZ, THU_9AM)).toBe('09:00:00');
  });
});
describe('HomeGreeting', () => {
  let root: Root, host: HTMLElement;
  beforeEach(() => { vi.useFakeTimers(); resetGreetingSession(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
  afterEach(async () => { setHomeEditing(false); await act(async () => { root.unmount(); }); vi.useRealTimers(); });
  it('first visit: small greeting, large first name, date and clock', async () => {
    await act(async () => { root.render(<HomeGreeting name="Tripti Rao" timezone={TZ} now={() => THU_9AM} />); });
    expect(host.textContent).toContain('Good morning');
    expect(host.textContent).toContain('Tripti');
    expect(host.textContent).not.toContain('Rao');
    expect(host.querySelector('[data-testid="home-date"]')!.textContent).toContain('Thursday 17 December');
    expect(host.querySelector('[data-testid="home-clock"]')!.textContent).toBe('09:00:00');
  });
  it('the name is bigger than the greeting', async () => {
    await act(async () => { root.render(<HomeGreeting name="Tripti" timezone={TZ} now={() => THU_9AM} />); });
    const size = (el: Element) => Number(/font-size:\s*([\d.]+)px/.exec(el.getAttribute('style')!)![1]);
    const small = [...host.querySelectorAll('div')].find(d => d.textContent === 'Good morning' && d.getAttribute('style')?.includes('font-size'))!;
    const name = host.querySelector('[data-testid="home-name"]')!;
    expect(name.getAttribute('role')).toBe('heading'); expect(name.getAttribute('aria-label')).toBe('Good morning, Tripti');
    expect(size(name)).toBeGreaterThan(size(small));
  });
  it('the clock is live: it moves on when time passes', async () => {
    let t = THU_9AM.getTime();
    await act(async () => { root.render(<HomeGreeting name="Tripti" timezone={TZ} now={() => new Date(t)} tickMs={1000} />); });
    expect(host.querySelector('[data-testid="home-clock"]')!.textContent).toBe('09:00:00');
    t += 5 * 60_000 + 7000;
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(host.querySelector('[data-testid="home-clock"]')!.textContent).toBe('09:05:07');
  });
  it('FB19 C16: by default the clock ticks every second', async () => {
    let t = THU_9AM.getTime();
    await act(async () => { root.render(<HomeGreeting name="Tripti" timezone={TZ} now={() => new Date(t)} />); });
    t += 1000;
    await act(async () => { vi.advanceTimersByTime(1000); });
    expect(host.querySelector('[data-testid="home-clock"]')!.textContent).toBe('09:00:01');
  });
  it('a later visit in the same session shows the date and clock but not the greeting or name', async () => {
    await act(async () => { root.render(<HomeGreeting name="Tripti" timezone={TZ} now={() => THU_9AM} />); });
    await act(async () => { root.unmount(); });
    root = createRoot(host);
    await act(async () => { root.render(<HomeGreeting name="Tripti" timezone={TZ} now={() => THU_9AM} />); });
    expect(host.textContent).not.toContain('Good morning');
    expect(host.textContent).not.toContain('Tripti');
    expect(host.querySelector('[data-testid="home-clock"]')).not.toBeNull();
  });
  it('no coach name yet: greeting word only, no empty large line', async () => {
    await act(async () => { root.render(<HomeGreeting name="  " timezone={TZ} now={() => THU_9AM} />); });
    expect(host.textContent).toContain('Good morning');
  });
  it('FB19 C10: the date and clock sit at the far right of the row (greeting stays on the left)', async () => {
    await act(async () => { root.render(<HomeGreeting name="Tripti" timezone={TZ} now={() => THU_9AM} />); });
    const row = host.querySelector('[data-testid="home-greeting"]')!;
    expect(row.getAttribute('style')).toMatch(/flex-direction:\s*row/);
    expect(row.getAttribute('style')).toMatch(/justify-content:\s*space-between/);
    const date = host.querySelector('[data-testid="home-date"]')!;
    expect(date.getAttribute('style')).toMatch(/text-align:\s*right/);
  });
  it('FB19 C16: the date line is hidden while the profile screen is open and returns after', async () => {
    await act(async () => { root.render(<HomeGreeting name="Tripti" timezone={TZ} now={() => THU_9AM} />); });
    expect(host.querySelector('[data-testid="home-date"]')).not.toBeNull();
    await act(async () => { setHomeEditing(true); });
    expect(host.querySelector('[data-testid="home-date"]')).toBeNull();
    expect(host.querySelector('[data-testid="home-greeting"]')).toBeNull();
    await act(async () => { setHomeEditing(false); });
    expect(host.querySelector('[data-testid="home-date"]')).not.toBeNull();
    expect(host.textContent).toContain('Good morning'); // the first-visit greeting is not lost by hiding
  });
});
