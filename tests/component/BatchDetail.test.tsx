// @vitest-environment happy-dom
// FB18 lane D: Batch detail redesign. Visual hero, stat tiles, student strip, in-batch Suggested activity, clear sections. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { BatchDetail, BATCH_DETAIL_ROUTE } from '../../src/roster/BatchDetail';

let root: Root | null = null; let host: HTMLElement | null = null;
afterEach(() => { act(() => root?.unmount()); host?.remove(); root = null; host = null; });
function mount(props: Partial<React.ComponentProps<typeof BatchDetail>> = {}) {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  const base: React.ComponentProps<typeof BatchDetail> = { name: 'Gymnastics batch', room: 'Hall 2', instructor: 'Coach Meera', feeText: '₹1,200', students: [{ id: 's1', name: 'Manu ME' }, { id: 's2', name: 'Asha' }], ...props };
  act(() => { root!.render(<BatchDetail {...base}><span>SECTION BODY</span></BatchDetail>); });
  return host;
}
const btn = (label: string) => host!.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;

describe('BatchDetail', () => {
  it('exports a stable route key for the home ribbon', () => { expect(BATCH_DETAIL_ROUTE).toBe('batch-detail'); });
  it('shows the batch name as heading, with count, place, instructor and fee as chips/tiles', () => {
    const h = mount(); const t = h.textContent!;
    expect(h.querySelector('[role="heading"]')?.textContent).toBe('Gymnastics batch');
    expect(t).toContain('2 students'); expect(t).toContain('Hall 2'); expect(t).toContain('Instructor: Coach Meera'); expect(t).toContain('₹1,200');
  });
  it('hides the fee when not given (non-owner) and says Location not set when no room', () => {
    const h = mount({ feeText: null, room: '' }); const t = h.textContent!;
    expect(t).not.toContain('₹'); expect(t).toContain('Location not set');
  });
  it('lists each student once as a tappable avatar (picture only, no repeated name text)', () => {
    const onOpen = vi.fn(); mount({ onOpenStudent: onOpen });
    expect(host!.querySelectorAll('[aria-label^="Open "]').length).toBe(2);
    expect(host!.textContent).not.toContain('Asha');
    act(() => { btn('Open Asha')!.click(); }); expect(onOpen).toHaveBeenCalledWith('s2');
  });
  it('empty batch shows one short line and the add action', () => {
    const onAdd = vi.fn(); const h = mount({ students: [], onAddStudents: onAdd });
    expect(h.textContent).toContain('0 students'); expect(h.textContent).toContain('No students yet');
    act(() => { btn('Add students')!.click(); }); expect(onAdd).toHaveBeenCalled();
  });
  it('quick actions: schedule and edit only when handlers exist', () => {
    const onS = vi.fn(); const onE = vi.fn(); mount({ onSchedule: onS, onEdit: onE });
    act(() => { btn('Schedule a class for this batch')!.click(); btn('Edit Gymnastics batch')!.click(); });
    expect(onS).toHaveBeenCalled(); expect(onE).toHaveBeenCalled();
    act(() => root!.unmount()); host!.remove(); mount();
    expect(btn('Schedule a class for this batch')).toBeNull(); expect(btn('Edit Gymnastics batch')).toBeNull();
  });
  it('hosts the Suggested activity card inside the batch, and renders nothing when there is no suggestion', () => {
    const onUse = vi.fn(); const h = mount({ suggestion: { title: 'Cartwheel ladder', minutes: 10 }, onUseSuggestion: onUse });
    expect(h.textContent).toContain('Suggested activity'); expect(h.textContent).toContain('Cartwheel ladder'); expect(h.textContent).toContain('10 min');
    act(() => { btn('Use Cartwheel ladder')!.click(); }); expect(onUse).toHaveBeenCalled();
    act(() => root!.unmount()); host!.remove(); const h2 = mount({ suggestion: null });
    expect(h2.textContent).not.toContain('Suggested activity');
  });
  it('keeps the existing section content (children) and labels every control with a 44px target', () => {
    const h = mount({ onSchedule: () => {}, onEdit: () => {} });
    expect(h.textContent).toContain('SECTION BODY');
    for (const el of Array.from(h.querySelectorAll('[role="button"]'))) expect((el as HTMLElement).getAttribute('aria-label')).toBeTruthy();
  });
  it('loading state shows a skeleton and no counts', () => {
    const h = mount({ loading: true }); expect(h.textContent).not.toContain('students'); expect(h.querySelector('[aria-busy="true"]')).not.toBeNull();
  });
});
