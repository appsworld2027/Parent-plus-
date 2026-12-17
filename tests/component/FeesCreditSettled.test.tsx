// @vitest-environment happy-dom
// V2-20 (QA W1b): an invoice settled by a credit note shows Paid, balance Rs 0, Rs 600 received on Rs 1,000: the screen must say WHY (credit Rs 400) and never show the raw ledger id. Services mocked; fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: { from: () => ({ select: () => ({ eq: () => ({ eq: async () => ({ data: [{ student_id: 's1', phone: '+919876543210' }], error: null }) }) }) }) } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/fees/MoneyPanel', () => ({ MoneyPanel: () => null }));
vi.mock('../../src/fees/MoneyScreens', () => ({ FeePlanVersionCard: () => null, PaymentSettingsForm: () => null, ReconciliationCard: () => null }));
vi.mock('../../src/fees/moneyService', () => ({ addFeeFollowup: vi.fn(), applyDueFeePlans: vi.fn(), recordReminder: vi.fn() }));
const invoice = { id: '3f2a9c1e-5b7d-4e21-9c0a-7d1e2f3a4b5c', credit_paise: 40000, academy_id: 'a', enrolment_id: 'e1', billing_month: '2026-12-01', due_on: '2026-12-05', amount_paise: 100000, paid_paise: 60000, balance_paise: 0,
  excess_paise: 0, test_paise: 0, student_name: 'Fictional Ria', batch_name: 'Clay Club', created_at: '2026-12-01T00:00:00Z', created_by: 'o', voided_at: null, voided_by: null, void_reason: null };
// 19:00 UTC on 5 Dec is 00:30 IST on 6 Dec: the UTC day and the academy day differ.
const pay = (id: string, amount: number, at: string) => ({ id, amount_paise: amount, source: 'manual', mode: 'live', paid_on: null, method: 'cash', reference: null, recorded_at: at, recorded_by: 'o', reversal: null });
const first = pay('p1111111-0000', 60000, '2026-12-05T10:00:00Z');
vi.mock('../../src/fees/service', async () => ({
  ...(await vi.importActual<object>('../../src/fees/service')),
  loadFeeContext: async () => ({ students: [{ id: 's1', name: 'Fictional Ria', age_years: 5, archived_at: null }], batches: [{ id: 'b1', name: 'Clay Club', room: '', monthly_fee_paise: 50000, archived_at: null }], enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }] }),
  allMonthInvoices: async () => [invoice], loadOverdueInvoices: async () => [], loadOpenDisputes: async () => ({ ids: [], available: true }),
  getInvoice: async () => ({ invoice, payments: [first] }),
}));
import { FeesScreen } from '../../src/fees/FeesScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { Linking, Share } from 'react-native';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const press = async (label: string) => { const el = host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null ?? [...host.querySelectorAll('[role="button"]')].find(b => b.textContent?.trim() === label) as HTMLElement | undefined; if (!el) throw new Error(`no ${label}`); await act(async () => { el.click(); }); await tick(); };

describe('Invoice settled by credit (V2-20)', () => {
  it('shows invoice, received, credit and balance that add up; no raw ledger id', async () => {
    await act(async () => { root.render(<FeedbackProvider><FeesScreen academy={{ id: 'a', timezone: 'Asia/Kolkata', name: 'Fictional Academy' }} owner="o" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); });
    await tick();
    await press('Open invoice for Fictional Ria');
    const t = host.textContent ?? '';
    expect(t).toContain('Invoice ₹1,000'); expect(t).toContain('Received ₹600'); expect(t).toContain('Credit ₹400'); expect(t).toContain('Balance ₹0');
    expect(t).not.toContain('3f2a9c1e'); expect(t).not.toContain('Ledger reference');
  });
});
