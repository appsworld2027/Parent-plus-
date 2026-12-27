// @vitest-environment happy-dom
// V6-SCR-05 in add mode and V6-R-23. No screen opens it yet (Classes and Today are later lanes), so it is checked here. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
// The page frame brings the app's bars and their native modules; only the screen's own content is under test.
vi.mock('../../src/v6/shell/Frame', () => ({ Page: ({ title, children }: { title: string; children: React.ReactNode }) => <div><h1>{title}</h1>{children}</div> }));
vi.mock('expo-image-picker', () => ({ launchImageLibraryAsync: vi.fn() }));
import { ScheduleScreen } from '../../src/v6/week/ScheduleScreen';
import type { Day, Sitting } from '../../src/v6/week/week';
import { ShellContext, type Shell } from '../../src/v6/shell/context';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const TIME = '[aria-label="Time, opens the time picker"]'; let WEEK: Sitting[] = [];
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const toast = vi.fn();
const shell = { route: 'b_schedule', params: { day: 'Tue' }, toast, hold: vi.fn() } as unknown as Shell;
const tap = async (label: string) => { await act(async () => { ((host.querySelector(`[aria-label="${label}"]`) ?? [...host.querySelectorAll('[role=button]')].find(e => e.textContent === label)) as HTMLElement).click(); }); };
const show = async (onAdd: (w: unknown[]) => Promise<boolean | { day: Day; date: string }>, onBack = vi.fn()) => {
  await act(async () => { root.render(<ShellContext.Provider value={shell}><ScheduleScreen academy="a" addDay="Tue" added={[]} week={WEEK} onBack={onBack} onRead={() => true} onAdd={onAdd} onPreview={vi.fn()} onLater={vi.fn()} /></ShellContext.Provider>); });
  return onBack;
};

const at = async (_: '4 PM') => { await act(async () => { host.querySelector<HTMLElement>(TIME)!.click(); }); };
describe('Add a class', () => {
  it('shows only the form, with the empty day picked and no steps', async () => {
    await show(async () => true);
    expect(host.textContent).toContain('Add a class on Tue');
    expect(host.textContent).not.toContain('Voice');
    expect(host.textContent).not.toContain('I’ll add this later');
    expect(host.querySelector('[role=progressbar]')).toBeNull();
  });
  // 4:00 PM is V6's sample, shown only as the way to write a time (QA-DEF-13447; 06-CONTENT-LIBRARY section 9 rule 5).
  it('holds no time the coach did not say, and adds nothing without one', async () => {
    const onAdd = vi.fn(async () => true);
    await show(onAdd); const box = host.querySelector<HTMLInputElement>(TIME)!; expect(box.value).toBe(''); expect(box.placeholder).toBe('🕓 Time');
    await tap('+ Add this class'); expect(onAdd).not.toHaveBeenCalled(); expect(toast).toHaveBeenLastCalledWith('Use a time like 4:00 PM');
  });
  it('adds that day, at the time given', async () => {
    const onAdd = vi.fn(async () => true);
    await show(onAdd); await at('4 PM'); await tap('+ Add this class');
    expect(onAdd).toHaveBeenCalledWith([{ day: 'Tue', start: '16:00', end: '17:00', name: 'My class' }]);
  });
  it('compares it with the classes there are (V6-R-63)', async () => { WEEK = [{ day: 'Tue', start: '16:30', end: '17:30', name: 'Clay' }]; const onAdd = vi.fn(async () => true as const); await show(onAdd); await at('4 PM'); expect(host.textContent).toContain('You already teach at this time'); await tap('Add anyway'); expect(onAdd).toHaveBeenCalledTimes(1); WEEK = []; });
  it('names the first date when today’s hour has gone', async () => {
    await show(async () => ({ day: 'Tue', date: '2026-12-29' })); await at('4 PM'); await tap('+ Add this class'); expect(toast).toHaveBeenLastCalledWith('Class added. Tue classes start on Tue, 29 Dec');
  });
  it('says so when it could not be saved, and Cancel leaves', async () => {
    const back = await show(async () => false); await at('4 PM');
    await tap('+ Add this class'); expect(toast).toHaveBeenLastCalledWith(expect.stringContaining('That class couldn’t be saved.'));
    await tap('Cancel'); expect(back).toHaveBeenCalled();
  });
});
describe('The sheet and the screen behind it', () => {
  const services = (over = {}) => ({ engine: null, hear: vi.fn(), see: vi.fn(), read: vi.fn(async () => [{ name: 'Beginners', days: ['Mon' as const], start: '16:00', end: null, place: null, chk: {} }]), ...over });
  const inSheet = async (label: string) => { await act(async () => { ([...document.querySelectorAll<HTMLElement>('[role=dialog] [role=button]')].find(e => (e.getAttribute('aria-label') ?? e.textContent) === label))!.click(); }); };
  const open = async (onRead: (w: Sitting[], from: string) => boolean, over = {}) => { vi.useFakeTimers(); await act(async () => { root.render(<ShellContext.Provider value={shell}><ScheduleScreen academy="a" added={[]} week={[]} services={services(over)} onBack={vi.fn()} onRead={onRead} onAdd={vi.fn()} onPreview={vi.fn()} onLater={vi.fn()} /></ShellContext.Provider>); }); await tap('⌨ Text'); await tap('Tap to write'); };
  const write = async () => { const box = document.querySelector('textarea')!; await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(box, 'Mon 4 pm Beginners'); box.dispatchEvent(new Event('input', { bubbles: true })); }); await inSheet('Set up my classes'); await act(async () => { await vi.advanceTimersByTimeAsync(3000); }); };
  afterEach(() => { vi.useRealTimers(); });
  it('hands over the classes with the way they came in, only at Save my classes (V6-R-54, 57)', async () => {
    const onRead = vi.fn(() => true); await open(onRead); await write(); expect(onRead).not.toHaveBeenCalled(); await inSheet('Save my classes'); expect(onRead).toHaveBeenCalledExactlyOnceWith([{ day: 'Mon', start: '16:00', end: '17:00', name: 'Beginners' }], 'text');
  });
  it('says so when all of it is in the week already, and closes', async () => { await open(() => false); await write(); await inSheet('Save my classes'); expect(toast).toHaveBeenLastCalledWith('This class is already in your week'); expect(document.querySelector('[role=dialog]')).toBeNull(); });
  it('closing gives the keyboard back to the button that opened it; Manual goes to the time', async () => {
    await open(() => true, { read: vi.fn(async () => []) }); await inSheet('Close'); await act(async () => { vi.advanceTimersByTime(1); }); expect(document.activeElement?.getAttribute('aria-label')).toBe('Tap to write');
    await tap('Tap to write'); await write(); await inSheet('✋ Manual'); await act(async () => { vi.advanceTimersByTime(1); }); expect(document.activeElement).toBe(host.querySelector(TIME));
  });
  it('says why when every date is a holiday, and keeps the form (QA-DEF-14992)', async () => { await show(async () => 'holiday' as never); await at('4 PM'); await tap('+ Add this class'); expect(toast).toHaveBeenLastCalledWith('No class was made: every date in the next 8 weeks is a holiday'); expect(host.querySelector<HTMLInputElement>(TIME)!.value).not.toBe(''); });
});
