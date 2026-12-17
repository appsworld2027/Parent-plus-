// @vitest-environment happy-dom
// QA-DEF-6316 (review): all three receipt call sites (on-screen text, Share, WhatsApp) carry the balance after THAT payment. Services are mocked; data is fictional.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: { from: () => ({ select: () => ({ eq: () => ({ eq: async () => ({ data: [{ student_id: 's1', phone: '+919876543210' }], error: null }) }) }) }) } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/fees/MoneyPanel', () => ({ MoneyPanel: () => null }));
vi.mock('../../src/fees/MoneyScreens', () => ({ FeePlanVersionCard: () => null, PaymentSettingsForm: () => null, ReconciliationCard: () => null }));
vi.mock('../../src/fees/moneyService', () => ({ addFeeFollowup: vi.fn(), applyDueFeePlans: vi.fn(), recordReminder: vi.fn() }));
const invoice = { id: 'i1', academy_id: 'a', enrolment_id: 'e1', billing_month: '2026-12-01', due_on: '2026-12-05', amount_paise: 50000, paid_paise: 50000, balance_paise: 0,
  excess_paise: 0, test_paise: 0, student_name: 'Fictional Ria', batch_name: 'Clay Club', created_at: '2026-12-01T00:00:00Z', created_by: 'o', voided_at: null, voided_by: null, void_reason: null };
// 19:00 UTC on 5 Dec is 00:30 IST on 6 Dec: the UTC day and the academy day differ.
const pay = (id: string, amount: number, at: string) => ({ id, amount_paise: amount, source: 'manual', mode: 'live', paid_on: null, method: 'cash', reference: null, recorded_at: at, recorded_by: 'o', reversal: null });
const first = pay('p1111111-0000', 20000, '2026-12-05T10:00:00Z'), second = pay('p2222222-0000', 30000, '2026-12-05T11:00:00Z');
vi.mock('../../src/fees/service', async () => ({
  ...(await vi.importActual<object>('../../src/fees/service')),
  loadFeeContext: async () => ({ students: [{ id: 's1', name: 'Fictional Ria', age_years: 5, archived_at: null }], batches: [{ id: 'b1', name: 'Clay Club', room: '', monthly_fee_paise: 50000, archived_at: null }], enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }] }),
  allMonthInvoices: async () => [invoice], loadOverdueInvoices: async () => [], loadOpenDisputes: async () => ({ ids: [], available: true }),
  getInvoice: async () => ({ invoice, payments: [second, first] }),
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

describe('Fees receipt balance after each payment (QA-DEF-6316)', () => {
  it('the screen text, Share and WhatsApp for each receipt all say the balance after that payment', async () => {
    const share = vi.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' } as never);
    const open = vi.spyOn(Linking, 'openURL').mockResolvedValue(undefined as never);
    await act(async () => { root.render(<FeedbackProvider><FeesScreen academy={{ id: 'a', timezone: 'Asia/Kolkata', name: 'Fictional Academy' }} owner="o" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); });
    await tick();
    await press('Open invoice for Fictional Ria');
    const views = [...host.querySelectorAll('[role="button"]')].filter(b => b.textContent?.trim() === 'View receipt');
    expect(views.length).toBe(2);
    // newest first in the list: [second, first]; open the older (first) receipt, then the newer one
    for (const [index, owed] of [[1, '₹300'], [0, '₹0']] as const) {
      await act(async () => { (host.querySelectorAll('[role="button"]') as NodeListOf<HTMLElement>)[0]; });
      const btn = [...host.querySelectorAll('[role="button"]')].filter(b => ['View receipt', 'Hide receipt'].includes(b.textContent?.trim() ?? ''))[index] as HTMLElement;
      await act(async () => { btn.click(); }); await tick();
      expect(host.textContent).toContain(`Balance after this payment: ${owed}`);
      const shareBtn = [...host.querySelectorAll('[role="button"]')].find(b => /^Share receipt/.test(b.textContent?.trim() ?? '')) as HTMLElement;
      await act(async () => { shareBtn.click(); }); await tick();
      expect(share).toHaveBeenLastCalledWith({ message: expect.stringContaining(`Balance after this payment: ${owed}`) });
      const wa = [...host.querySelectorAll('[role="button"]')].find(b => b.textContent?.trim() === 'Send receipt on WhatsApp') as HTMLElement;
      await act(async () => { wa.click(); }); await tick();
      expect(decodeURIComponent(String(open.mock.lastCall?.[0]))).toContain(`Balance after this payment: ${owed}`);
      await act(async () => { btn.click(); }); await tick(); // hide again
    }
  });
});
