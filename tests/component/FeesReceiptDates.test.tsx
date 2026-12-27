// @vitest-environment happy-dom
// P101 Batch A (QA-DEF-2003 follow-up): the Fees invoice detail shows the receipt day and the
// "Recorded" time in the academy timezone. Services are mocked; data is fictional.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/fees/MoneyPanel', () => ({ MoneyPanel: () => null }));
vi.mock('../../src/fees/MoneyScreens', () => ({ FeePlanVersionCard: () => null, PaymentSettingsForm: () => null, ReconciliationCard: () => null }));
vi.mock('../../src/fees/moneyService', () => ({ addFeeFollowup: vi.fn(), applyDueFeePlans: vi.fn(), recordReminder: vi.fn() }));
const invoice = { id: 'i1', academy_id: 'a', enrolment_id: 'e1', billing_month: '2026-12-01', due_on: '2026-12-05', amount_paise: 50000, paid_paise: 50000, balance_paise: 0,
  excess_paise: 0, test_paise: 0, student_name: 'Fictional Ria', batch_name: 'Clay Club', created_at: '2026-12-01T00:00:00Z', created_by: 'o', voided_at: null, voided_by: null, void_reason: null };
// 19:00 UTC on 5 Dec is 00:30 IST on 6 Dec: the UTC day and the academy day differ.
const payment = { id: 'p1111111-0000', amount_paise: 50000, source: 'manual', mode: 'live', paid_on: null, method: 'cash', reference: null, recorded_at: '2026-12-05T19:00:00Z', recorded_by: 'o', reversal: null };
vi.mock('../../src/fees/service', async () => ({
  ...(await vi.importActual<object>('../../src/fees/service')),
  loadFeeContext: async () => ({ students: [{ id: 's1', name: 'Fictional Ria', age_years: 5, archived_at: null }], batches: [{ id: 'b1', name: 'Clay Club', room: '', monthly_fee_paise: 50000, archived_at: null }], enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }] }),
  allMonthInvoices: async () => [invoice], loadOverdueInvoices: async () => [], loadOpenDisputes: async () => ({ ids: [], available: true }),
  getInvoice: async () => ({ invoice, payments: [payment] }),
}));
import { FeesScreen } from '../../src/fees/FeesScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const press = async (label: string) => { const el = host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null ?? [...host.querySelectorAll('[role="button"]')].find(b => b.textContent?.trim() === label) as HTMLElement | undefined; if (!el) throw new Error(`no ${label}`); await act(async () => { el.click(); }); await tick(); };

/** v6extra-fees.test.tsx runs this file again on the V6 screens, which write a day as V6 does. */
const V6 = (globalThis as { V6_LOOK?: boolean }).V6_LOOK === true;
describe('Fees receipt dates in academy time', () => {
  it('the receipt row, Recorded line and receipt text use the IST day, never the UTC day or a raw ISO time', async () => {
    await act(async () => { root.render(<FeedbackProvider><FeesScreen academy={{ id: 'a', timezone: 'Asia/Kolkata', name: 'Fictional Academy' }} owner="o" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); });
    await tick();
    await press('Open invoice for Fictional Ria');
    const receipt = host.querySelector('[data-testid="fee-receipt"]')!.textContent!;
    expect(receipt).toContain(V6 ? 'Sun, 6 Dec 2026 · Cash' : '2026-12-06 · Cash');
    expect(receipt).not.toMatch(/2026-12-05|5 Dec/);
    expect(receipt).toContain(V6 ? 'Recorded Sun, 6 Dec, 00:30' : 'Recorded Sun 6 Dec, 00:30');
    if (V6) expect(host.textContent).toContain('Sat, 5 Dec'); // the day it is due, under the title
    expect(receipt).not.toMatch(/\dT\d/);
    await press('View receipt');
    expect(host.textContent).toContain('Date: 2026-12-06');
    expect(host.textContent).not.toMatch(/coding partner/i);
  });
});
