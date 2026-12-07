// @vitest-environment happy-dom
// P101 fees batch: QA-DEF-2004 (fee plan says "Add a batch" while batches load) and QA-DEF-2211 (payment-method chips
// expose the selection only as text). Services are mocked; data is fictional.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/fees/MoneyPanel', () => ({ MoneyPanel: () => null }));
vi.mock('../../src/fees/moneyService', () => ({ addFeeFollowup: vi.fn(), applyDueFeePlans: vi.fn(), recordReminder: vi.fn(), setFeePlan: vi.fn(), loadPaymentSettings: async () => null, savePaymentSettings: vi.fn(), loadReconciliation: vi.fn() }));
const ctx = vi.hoisted(() => ({ release: null as null | (() => void) }));
const context = { students: [{ id: 's1', name: 'Fictional Ria', age_years: 5, archived_at: null }], batches: [{ id: 'b1', name: 'Clay Club', room: '', monthly_fee_paise: 50000, archived_at: null }], enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }] };
vi.mock('../../src/fees/service', async () => ({
  ...(await vi.importActual<object>('../../src/fees/service')),
  loadFeeContext: () => new Promise(resolve => { ctx.release = () => resolve(context); }),
  allMonthInvoices: async () => [], loadOverdueInvoices: async () => [], loadOpenDisputes: async () => ({ ids: [], available: true }),
}));
import { FeesScreen } from '../../src/fees/FeesScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const find = (label: string) => (host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null) ?? ([...host.querySelectorAll('[role="button"],[role="radio"]')].find(b => b.textContent?.trim() === label) as HTMLElement | undefined) ?? null;
const press = async (label: string) => { const el = find(label); if (!el) throw new Error(`no ${label}`); await act(async () => { el.click(); }); await tick(); };
beforeEach(async () => {
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); ctx.release = null;
  await act(async () => { root.render(<FeedbackProvider><FeesScreen academy={{ id: 'a', timezone: 'Asia/Kolkata', name: 'Fictional Academy' }} owner="o" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); });
  await tick();
});
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('Fee plan while batches load (QA-DEF-2004)', () => {
  it('shows a loading line, never "Add a batch", until the batches arrive; then the batch card', async () => {
    await press('Fee plan');
    expect(host.textContent).not.toContain('Add a batch before setting a fee plan.');
    expect(host.textContent).toContain('Loading your batches…');
    await act(async () => { ctx.release!(); }); await tick();
    expect(host.textContent).not.toContain('Add a batch before setting a fee plan.');
    expect(host.textContent).toContain('Clay Club');
  });
});
describe('Payment-method chips (QA-DEF-2211)', () => {
  it('are a radio group with aria-checked on the selected method', async () => {
    await act(async () => { ctx.release!(); }); await tick();
    await press('Record fee for Fictional Ria');
    const group = host.querySelector('[role="radiogroup"]');
    expect(group).not.toBeNull();
    const radios = [...group!.querySelectorAll('[role="radio"]')];
    expect(radios.map(r => r.textContent?.trim())).toEqual(['CASH', 'BANK', 'UPI', 'OTHER']);
    expect(radios.map(r => r.getAttribute('aria-checked'))).toEqual(['true', 'false', 'false', 'false']);
    await act(async () => { (radios[2] as HTMLElement).click(); }); await tick();
    expect([...host.querySelectorAll('[role="radio"]')].map(r => r.getAttribute('aria-checked'))).toEqual(['false', 'false', 'true', 'false']);
  });
});
