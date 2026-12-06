// @vitest-environment happy-dom
// QA-DEF-2210 (fees part, P105): after "Confirm fee save" the dialog closes and its opener is gone, so focus fell to the
// page root and the next Tab restarted at the top. Focus now moves to the screen heading. Services are mocked; data is fictional.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => '44444444-4444-4444-8444-444444444444' }));
vi.mock('../../src/deviceStorage', () => { const m = new Map<string, string>(); return { deviceStorage: { getItem: async (k: string) => m.get(k) ?? null, setItem: async (k: string, v: string) => { m.set(k, v); }, removeItem: async (k: string) => { m.delete(k); } } }; });
vi.mock('../../src/fees/MoneyPanel', () => ({ MoneyPanel: () => null }));
vi.mock('../../src/fees/moneyService', () => ({ addFeeFollowup: vi.fn(), applyDueFeePlans: vi.fn(), recordReminder: vi.fn(), setFeePlan: vi.fn(), loadPaymentSettings: async () => null, savePaymentSettings: vi.fn(), loadReconciliation: vi.fn() }));
const context = { students: [{ id: 's1', name: 'Fictional Ria', age_years: 5, archived_at: null }], batches: [{ id: 'b1', name: 'Clay Club', room: '', monthly_fee_paise: 50000, archived_at: null }], enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }] };
vi.mock('../../src/fees/service', async () => ({
  ...(await vi.importActual<object>('../../src/fees/service')),
  loadFeeContext: async () => context,
  allMonthInvoices: async () => [], loadOverdueInvoices: async () => [], loadOpenDisputes: async () => ({ ids: [], available: true }),
  executeFee: async () => { return '33333333-3333-4333-8333-333333333333'; },
  getInvoice: async () => { throw new Error('offline'); },
}));
import { FeesScreen } from '../../src/fees/FeesScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const find = (label: string) => (document.querySelector(`[aria-label="${label}"]`) as HTMLElement | null) ?? ([...document.querySelectorAll('[role="button"]')].find(b => b.textContent?.trim() === label) as HTMLElement | undefined) ?? null;
const press = async (label: string) => { const el = find(label); if (!el) throw new Error(`no ${label}`); await act(async () => { el.click(); }); await tick(); };
const type = async (label: string, value: string) => {
  const input = document.querySelector(`input[aria-label="${label}"]`) as HTMLInputElement | null; if (!input) throw new Error(`no input ${label}`);
  await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value); input.dispatchEvent(new Event('input', { bubbles: true })); }); await tick();
};
beforeEach(async () => {
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<FeedbackProvider><FeesScreen academy={{ id: '11111111-1111-4111-8111-111111111111', timezone: 'Asia/Kolkata', name: 'Fictional Academy' }} owner="22222222-2222-4222-8222-222222222222" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); });
  await tick();
});
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('Focus after Confirm fee save (QA-DEF-2210)', () => {
  it('moves to the screen heading, not the page root', async () => {
    await press('Record fee for Fictional Ria');
    await type('Amount received (₹)', '500');
    await press('Review fee received');
    await press('Confirm fee save');
    const active = document.activeElement as HTMLElement | null;
    expect(active).not.toBe(document.body);
    expect(active?.getAttribute('role')).toBe('heading');
  });
});
