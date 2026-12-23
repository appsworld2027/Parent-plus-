// @vitest-environment happy-dom
// V6-SCR-05 in add mode and V6-R-23. No screen opens it yet (Classes and Today are later lanes), so it is checked here. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
// The shared SVG stub has no RadialGradient, which the V6 background uses.
vi.mock('react-native-svg', () => { const Nothing = () => null; return { default: Nothing, Defs: Nothing, RadialGradient: Nothing, LinearGradient: Nothing, Rect: Nothing, Stop: Nothing }; });
vi.mock('expo-image-picker', () => ({ launchImageLibraryAsync: vi.fn() }));
import { ScheduleScreen } from '../../src/v6/week/ScheduleScreen';
import { createLibrary } from '../../src/library';
import type { Look } from '../../src/v6/week/look';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const lib = createLibrary({ subject: 'drawing', subjectName: 'Drawing & Art' });
const look: Look = { lib, subject: 'drawing', subjectName: 'Drawing & Art', main: lib.look.palette.main, accent: lib.look.palette.accent, first: 'Ananya', coachName: 'Coach Ananya' };
const tap = async (label: string) => { await act(async () => { (host.querySelector(`[aria-label="${label}"]`) as HTMLElement).click(); }); };
const show = async (onAdd: (w: unknown[]) => Promise<boolean>, onBack = vi.fn()) => {
  await act(async () => { root.render(<ScheduleScreen look={look} academy="a" addDay="Tue" added={[]} engine={null} onBack={onBack} onRead={vi.fn()} onAdd={onAdd} onPreview={vi.fn()} onLater={vi.fn()} />); });
  return onBack;
};

describe('Add a class', () => {
  it('shows only the form, with the empty day picked and no steps', async () => {
    await show(async () => true);
    expect(host.textContent).toContain('Add a class on Tue');
    expect(host.textContent).not.toContain('Voice');
    expect(host.textContent).not.toContain('I’ll add this later');
    expect(host.querySelector('[role=progressbar]')).toBeNull();
  });
  it('adds that day, at the time given', async () => {
    const onAdd = vi.fn(async () => true);
    await show(onAdd); await tap('+ Add this class');
    expect(onAdd).toHaveBeenCalledWith([{ day: 'Tue', start: '16:00', end: '17:00', name: 'My class' }]);
  });
  it('says so when it could not be saved, and Cancel leaves', async () => {
    const back = await show(async () => false);
    await tap('+ Add this class'); expect(host.textContent).toContain('That class couldn’t be saved.');
    await tap('Cancel'); expect(back).toHaveBeenCalled();
  });
});
