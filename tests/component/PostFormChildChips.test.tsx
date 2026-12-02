// @vitest-environment happy-dom
// Browserless test for V3 Post items 28-29: One child shows a child chip picker (no combobox).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/photos/PhotoControl', () => ({ PhotoControl: () => null }));
vi.mock('../../src/observations/ParentModuleReview', () => ({ ParentModuleReview: () => null }));
vi.mock('../../src/observations/WhatsAppReview', () => ({ WhatsAppReview: () => null }));
vi.mock('../../src/observations/service', () => ({
  loadObservationContext: async () => ({ batches: [{ id: 'b1', name: 'Clay Club', archived_at: null }],
    students: [{ id: 's1', name: 'Fictional Ria', archived_at: null }, { id: 's2', name: 'Fictional Dev', archived_at: null }],
    enrolments: [{ batch_id: 'b1', student_id: 's1', starts_on: '2000-01-01', ends_on: null }, { batch_id: 'b1', student_id: 's2', starts_on: '2000-01-01', ends_on: null }], sessions: [] }),
  listObservations: async () => ({ observations: [], more: false }), getObservation: async () => ({}), saveObservation: async () => ({}), observationFailure: (_: unknown, f: string) => f }));
import { ObservationsScreen } from '../../src/observations/ObservationsScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const button = (name: string) => [...host.querySelectorAll('[role="button"]')].find(n => (n.getAttribute('aria-label') ?? n.textContent) === name) as HTMLElement | undefined;
const click = async (name: string) => { const n = button(name); if (!n) throw new Error(`missing ${name}`); await act(async () => { n.click(); }); await tick(); };
beforeEach(async () => {
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<FeedbackProvider><ObservationsScreen academy={{ id: 'a1', name: 'Fictional', timezone: 'Asia/Kolkata' } as any} owner="o1" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); }); await tick();
  await act(async () => { const sel = host.querySelector('select[aria-label="Feedback batch"]') as HTMLSelectElement; Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(sel, 'b1'); sel.dispatchEvent(new Event('change', { bubbles: true })); }); await tick();
});
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('Post child chips (V3)', () => {
  it('PST-UI-10 One child shows a chip per enrolled child and no student combobox', async () => {
    await click('One child');
    expect(host.querySelector('select[aria-label="Student for this feedback"]')).toBeNull();
    expect(button('Fictional Ria')).toBeDefined(); expect(button('Fictional Dev')).toBeDefined();
  });
  it('PST-UI-11 tapping a child chip selects only that child; tapping another switches', async () => {
    await click('One child'); await click('Fictional Ria');
    expect(button('Fictional Ria')!.getAttribute('aria-pressed')).toBe('true'); expect(host.textContent).toContain('Selected students: 1');
    await click('Fictional Dev');
    expect(button('Fictional Ria')!.getAttribute('aria-pressed')).toBe('false'); expect(button('Fictional Dev')!.getAttribute('aria-pressed')).toBe('true'); expect(host.textContent).toContain('Selected students: 1');
  });
  it('PST-UI-12 Whole batch selects every enrolled child by default', () => { expect(host.textContent).toContain('Selected students: 2'); });
});
