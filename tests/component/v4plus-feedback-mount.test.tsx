// @vitest-environment happy-dom
// W4 lane L11 (P139) mount: the Feedback studio (14.02, 14.03, 15.03, 14.04) and the Sample report preview (14.07) inside the
// V4 Post update screen (src/observations/ObservationsScreen.tsx), only when personalisedSpace is on. Flag off: the V4 screen
// is unchanged. A studio draft is saved with the existing saveObservation(…, 'draft') for one child. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/photos/PhotoControl', () => ({ PhotoControl: () => null }));
vi.mock('../../src/observations/ParentModuleReview', () => ({ ParentModuleReview: () => null }));
const saved = vi.hoisted(() => [] as unknown[]);
const lists = vi.hoisted(() => ({ n: 0 }));
vi.mock('../../src/observations/service', () => ({
  loadObservationContext: async () => ({
    batches: [{ id: 'b1', name: 'Little Strokes Drawing', archived_at: null }, { id: 'b2', name: 'Jolly Phonics', archived_at: null }, { id: 'b3', name: 'Old Clay', archived_at: '2026-01-01' }],
    students: [{ id: 's1', name: 'Ria Sharma', archived_at: null }, { id: 's2', name: 'Kabir Mehta', archived_at: null }, { id: 's3', name: 'Meera Iyer', archived_at: null }],
    enrolments: [{ batch_id: 'b1', student_id: 's1', starts_on: '2000-01-01', ends_on: null }, { batch_id: 'b1', student_id: 's2', starts_on: '2000-01-01', ends_on: null },
      { batch_id: 'b2', student_id: 's3', starts_on: '2000-01-01', ends_on: null }], sessions: [] }),
  listObservations: async () => { lists.n++; return { observations: [], more: false }; },
  getObservation: async () => ({}),
  saveObservation: async (academy: string, draft: { id: string }, status: string) => { saved.push({ academy, draft, status }); return { ...draft, status }; },
  observationFailure: (_: unknown, f: string) => f,
}));
import { ObservationsScreen } from '../../src/observations/ObservationsScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const q = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const press = async (label: string) => { const el = q(label); if (!el) throw new Error(`No control "${label}"`); await act(async () => { el.click(); }); await tick(); };
const typeInto = async (label: string, v: string) => { const el = q(label) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
async function mount() {
  await act(async () => { root.render(<FeedbackProvider><ObservationsScreen academy={{ id: 'a1', name: 'Fictional', timezone: 'Asia/Kolkata' } as any} owner="o1" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); });
  await tick();
}
beforeEach(() => { saved.length = 0; lists.n = 0; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; });

describe('Feedback studio mount in Post update', () => {
  it('flag off (unset or off): the V4 screen is unchanged, no studio and no sample report', async () => {
    await mount();
    const off = host.innerHTML;
    expect(host.textContent).toContain('Post update');
    expect(host.textContent).not.toContain('Make progress visible.');
    expect(host.textContent).not.toContain('Progress report preview');
    await act(async () => { root.unmount(); }); root = createRoot(host);
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    await mount();
    expect(host.innerHTML).toBe(off);
  });
  it('flag on: the studio shows above the workspace history, with a class choice (active classes only)', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on';
    await mount();
    const t = host.textContent!;
    expect(t.indexOf('Make progress visible.')).toBeGreaterThan(-1);
    expect(t.indexOf('Make progress visible.')).toBeLessThan(t.indexOf('Workspace history'));
    expect(q('Class: Little Strokes Drawing')!.getAttribute('aria-pressed')).toBe('true');
    expect(q('Class: Jolly Phonics')).not.toBeNull();
    expect(q('Class: Old Clay')).toBeNull();
    expect(t).toContain('Progress report preview');
  });
  it('14.02: the class name picks the pack, so the areas are the drawing dimensions; only that class\'s children are offered', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on';
    await mount();
    expect(q('Area: line control')).not.toBeNull();
    expect(q('For Ria Sharma')).not.toBeNull();
    expect(q('For Kabir Mehta')).not.toBeNull();
    expect(q('For Meera Iyer')).toBeNull();
  });
  it('privacy: switching class starts a fresh studio, so a prepared draft never moves to another class\'s child', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on';
    await mount();
    await typeInto('Feedback draft', 'drew a calm spiral');
    await press('Prepare from my note');
    expect(q('Review before sharing: Ria Sharma')).not.toBeNull();
    await press('Class: Jolly Phonics');
    expect(q('For Meera Iyer')).not.toBeNull();
    expect(q('For Ria Sharma')).toBeNull();
    expect(host.textContent).not.toContain('DRAFT · NEEDS YOUR APPROVAL');
    expect(saved).toEqual([]);
  });
  it('14.04: Review before sharing saves one child\'s draft with the existing saveObservation(…, "draft") and refreshes history', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on';
    await mount();
    const before = lists.n;
    await press('Area: line control');
    await typeInto('Feedback draft', 'drew a calm spiral');
    await press('Prepare from my note');
    await press('Review before sharing: Ria Sharma');
    expect(saved).toEqual([{ academy: 'a1', status: 'draft', draft: { id: 'uuid-new', batch: 'b1', session: '', audience: 'student', recipients: ['s1'],
      note: 'Drew a calm spiral.\nWe worked on: line control.', revision: 0, status: 'draft' } }]);
    expect(lists.n).toBeGreaterThan(before);
  });
});
