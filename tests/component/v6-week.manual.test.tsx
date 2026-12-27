// @vitest-environment happy-dom
// V6.4, the manual form of "Tell us when you teach": the clash (CHG-01), the exact repeat (CHG-02), the empty boxes and the button (CHG-13), the time row (CHG-14, 15), the days in one row (CHG-16), the dark lists (CHG-17). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { ManualForm } from '../../src/v6/week/ManualForm';
import type { Day, Sitting } from '../../src/v6/week/week';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const on = (days: string, start: string, end: string, name: string): Sitting[] => days.split(' ').map(d => ({ day: d as Day, start, end, name }));
const WEEK = [...on('Mon Wed', '16:00', '17:00', 'Beginners'), ...on('Mon', '17:00', '18:30', 'Advanced')];
beforeEach(() => { vi.useFakeTimers(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });
const say = vi.fn(), find = (label: string) => (host.querySelector(`[aria-label="${label}"]`) ?? [...host.querySelectorAll('[role=button],button')].find(e => e.textContent === label)) as HTMLElement;
const tap = async (label: string) => { await act(async () => { find(label).click(); }); };
const show = async (onAdd = vi.fn(async (_: Sitting[]) => true as const), week = WEEK, startDay: Day | null = null) => { say.mockClear(); await act(async () => { root.render(<ManualForm week={week} startDay={startDay} onAdd={onAdd} say={say} />); }); return onAdd; };
const time = () => find('Time, opens the time picker') as HTMLInputElement, name = () => find('Class name') as HTMLInputElement, row = () => host.querySelector('[aria-label="Pick a time"]');
const type = (box: HTMLInputElement, text: string) => act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(box, text); box.dispatchEvent(new Event('input', { bubbles: true })); });
const pick = (label: string, value: string) => act(async () => { const s = find(label) as HTMLSelectElement; s.value = value; s.dispatchEvent(new Event('change', { bubbles: true })); });

describe('the time row', () => {
  it('is empty and closed at first; a tap on Time opens it at 4:00 PM', async () => {
    await show(); expect(time().value).toBe(''); expect(time().placeholder).toBe('🕓 Time'); expect(time().readOnly).toBe(true); expect(name().placeholder).toBe('Class name, e.g. Beginners'); expect(row()).toBeNull();
    await act(async () => { time().click(); }); expect(time().value).toBe('4:00 PM'); expect(row()).not.toBeNull(); expect(time().getAttribute('aria-expanded')).toBe('true');
  });
  it('sets hour, minutes in fives, and AM or PM', async () => {
    await show(); await act(async () => { time().click(); }); expect([...(find('Minutes') as HTMLSelectElement).options].map(o => o.value)).toEqual(['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55']);
    await pick('Hour', '9'); await pick('Minutes', '35'); await tap('AM'); expect(time().value).toBe('9:35 AM'); expect(find('AM').getAttribute('aria-pressed')).toBe('true');
  });
  it('closes on Time again, on a touch elsewhere, when the focus moves on, and on Escape; what was picked stays', async () => {
    await show(); const open = async () => { if (!row()) await act(async () => { time().click(); }); expect(row()).not.toBeNull(); };
    await open(); await pick('Hour', '6'); await act(async () => { time().click(); }); expect(row()).toBeNull(); expect(time().value).toBe('6:00 PM');
    await open(); const on = (at: Element, what: string) => act(async () => { at.dispatchEvent(new Event(what, { bubbles: true })); await vi.advanceTimersByTimeAsync(1); });
    // What is pressed stands still until the finger is up again and the press has counted (QA-DEF-14983).
    const add = find('+ Add this class'); await on(add, 'pointerdown'); await on(add, 'focusin'); expect(row()).not.toBeNull(); await on(add, 'pointerup'); expect(row()).not.toBeNull(); await on(document.body, 'click'); expect(row()).toBeNull();
    await open(); await on(document.body, 'pointerdown'); await on(document.body, 'pointercancel'); expect(row()).toBeNull(); /* the finger scrolls */
    await open(); await on(document.body, 'pointerdown'); await on(document.body, 'pointerup'); await act(async () => { await vi.advanceTimersByTimeAsync(450); }); expect(row()).toBeNull(); /* a press that is no click */
    await open(); await act(async () => { name().dispatchEvent(new Event('focusin', { bubbles: true })); }); expect(row()).toBeNull();
    await open(); await act(async () => { find('Hour').dispatchEvent(new Event('pointerdown', { bubbles: true })); }); expect(row()).not.toBeNull();
    const over = vi.fn(); document.addEventListener('keyup', over); await act(async () => { find('Hour').dispatchEvent(new KeyboardEvent('keyup', { key: 'Escape', bubbles: true })); }); document.removeEventListener('keyup', over);
    expect(row()).toBeNull(); expect(document.activeElement).toBe(time()); expect(over).not.toHaveBeenCalled(); expect(time().value).toBe('6:00 PM');
  });
});
describe('adding a class', () => {
  it('takes the accent colour only when days, time and name are there, says what is missing, and is empty afterwards', async () => {
    const onAdd = await show(undefined, []); const button = () => find('+ Add this class'), colour = () => getComputedStyle(button()).backgroundColor, plain = colour();
    await tap('+ Add this class'); expect(say).toHaveBeenLastCalledWith('Pick at least one day'); await tap('Tue'); await tap('+ Add this class'); expect(say).toHaveBeenLastCalledWith('Use a time like 4:00 PM'); expect(onAdd).not.toHaveBeenCalled();
    await act(async () => { time().click(); }); expect(colour()).toBe(plain); await type(name(), 'Clay'); expect(colour()).not.toBe(plain);
    await tap('+ Add this class'); expect(onAdd).toHaveBeenCalledWith([{ day: 'Tue', start: '16:00', end: '17:00', name: 'Clay' }]);
    expect(time().value).toBe(''); expect(name().value).toBe(''); expect(find('Tue').getAttribute('aria-pressed')).toBe('false'); expect(colour()).toBe(plain);
  });
  it('a second quick tap after an add does nothing (QA-DEF-13332)', async () => {
    const onAdd = await show(undefined, []); await tap('Tue'); await act(async () => { time().click(); }); await tap('+ Add this class'); await tap('+ Add this class'); expect(onAdd).toHaveBeenCalledTimes(1); expect(say).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(500); }); await tap('+ Add this class'); expect(say).toHaveBeenLastCalledWith('Pick at least one day');
  });
  it('keeps what was typed when it was not added', async () => { await show(vi.fn(async () => false) as never, []); await tap('Tue'); await act(async () => { time().click(); }); await type(name(), 'Clay'); await tap('+ Add this class'); expect(name().value).toBe('Clay'); expect(time().value).toBe('4:00 PM'); });
});
describe('a time that is taken', () => {
  it('names the class, shows the day on request, offers the next free time and lets the coach add anyway', async () => {
    const onAdd = await show(); await tap('Mon'); await tap('Wed'); await act(async () => { time().click(); }); const said = () => host.querySelector('[data-testid="v6-clash"]')!;
    expect(said().getAttribute('role')).toBe('status'); expect(said().textContent).toContain('You already teach at this time'); expect(said().textContent).toContain('Beginners · Mon · Wed · 4 – 5 PM'); expect(said().textContent).not.toContain('Advanced');
    await tap('See my classes on Mon, Wed'); expect(find('See my classes on Mon, Wed').getAttribute('aria-expanded')).toBe('true'); expect(said().textContent).toContain('5 – 6:30 PM · Advanced');
    expect(find('Add anyway')).toBeTruthy(); await tap('Use 6:30 PM instead'); expect(time().value).toBe('6:30 PM'); expect(document.activeElement).toBe(time()); expect(said().textContent).toBe(''); expect(find('+ Add this class')).toBeTruthy();
    await pick('Hour', '4'); await pick('Minutes', '00'); await tap('Add anyway'); expect(onAdd).toHaveBeenCalledTimes(1);
  });
  it('blocks an exact repeat', async () => {
    const onAdd = await show(); await tap('Mon'); await act(async () => { time().click(); }); await type(name(), 'beginners'); const button = find('Already in your week');
    expect(button.getAttribute('aria-disabled')).toBe('true'); expect(host.textContent).toContain('This class is already in your week'); await act(async () => { button.click(); }); expect(onAdd).not.toHaveBeenCalled();
  });
});
