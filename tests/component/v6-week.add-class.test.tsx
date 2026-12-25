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
import type { Day } from '../../src/v6/week/week';
import { ShellContext, type Shell } from '../../src/v6/shell/context';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const toast = vi.fn();
const shell = { route: 'b_schedule', params: { day: 'Tue' }, toast, hold: vi.fn() } as unknown as Shell;
const tap = async (label: string) => { await act(async () => { ((host.querySelector(`[aria-label="${label}"]`) ?? [...host.querySelectorAll('[role=button]')].find(e => e.textContent === label)) as HTMLElement).click(); }); };
const show = async (onAdd: (w: unknown[]) => Promise<boolean | { day: Day; date: string }>, onBack = vi.fn()) => {
  await act(async () => { root.render(<ShellContext.Provider value={shell}><ScheduleScreen academy="a" addDay="Tue" added={[]} engine={null} onBack={onBack} onRead={vi.fn()} onAdd={onAdd} onPreview={vi.fn()} onLater={vi.fn()} /></ShellContext.Provider>); });
  return onBack;
};

const at = (time: string) => act(async () => { const box = host.querySelector<HTMLInputElement>('[aria-label="Time"]')!; Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(box, time); box.dispatchEvent(new Event('input', { bubbles: true })); });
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
    await show(onAdd); const box = host.querySelector<HTMLInputElement>('[aria-label="Time"]')!; expect(box.value).toBe(''); expect(box.placeholder).toBe('4:00 PM');
    await tap('+ Add this class'); expect(onAdd).not.toHaveBeenCalled(); expect(toast).toHaveBeenLastCalledWith('Use a time like 4:00 PM');
  });
  it('adds that day, at the time given', async () => {
    const onAdd = vi.fn(async () => true);
    await show(onAdd); await at('4 PM'); await tap('+ Add this class');
    expect(onAdd).toHaveBeenCalledWith([{ day: 'Tue', start: '16:00', end: '17:00', name: 'My class' }]);
  });
  it('names the first date when today’s hour has gone', async () => {
    await show(async () => ({ day: 'Tue', date: '2026-12-29' })); await at('4 PM'); await tap('+ Add this class'); expect(toast).toHaveBeenLastCalledWith('Class added. Tue classes start on Tue, 29 Dec');
  });
  it('says so when it could not be saved, and Cancel leaves', async () => {
    const back = await show(async () => false); await at('4 PM');
    await tap('+ Add this class'); expect(toast).toHaveBeenLastCalledWith(expect.stringContaining('That class couldn’t be saved.'));
    await tap('Cancel'); expect(back).toHaveBeenCalled();
  });
});
describe('How the week came in', () => {
  it('is told with the week that was read (V6-PER-03)', async () => {
    const onRead = vi.fn(); await act(async () => { root.render(<ShellContext.Provider value={shell}><ScheduleScreen academy="a" added={[]} engine={null} onBack={vi.fn()} onRead={onRead} onAdd={vi.fn()} onPreview={vi.fn()} onLater={vi.fn()} /></ShellContext.Provider>); });
    await act(async () => { ([...host.querySelectorAll('[role=radio],[role=tab],[role=button]')].find(e => e.textContent?.includes('Text')) as HTMLElement).click(); });
    const box = host.querySelector('textarea')!; await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(box, 'Mon 4 pm Beginners'); box.dispatchEvent(new Event('input', { bubbles: true })); });
    await tap('Read my schedule'); expect(onRead).toHaveBeenCalledTimes(1); expect(onRead.mock.calls[0][0]).toHaveLength(1); expect(onRead.mock.calls[0][2]).toBe('text');
  });
});
