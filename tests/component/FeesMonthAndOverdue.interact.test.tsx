// @vitest-environment happy-dom
// QA-PC-006/008 (Needs you "N fees overdue" opens Fees on the Overdue filter) and QA-PC-007 (Monthly invoices opens on the
// month the coach was looking at, says it in words, and the Confirm text repeats it). Services are mocked; data is fictional.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/fees/MoneyPanel', () => ({ MoneyPanel: () => null }));
vi.mock('../../src/fees/moneyService', () => ({ addFeeFollowup: vi.fn(), applyDueFeePlans: vi.fn(), recordReminder: vi.fn(), setFeePlan: vi.fn(), loadPaymentSettings: async () => null, savePaymentSettings: vi.fn(), loadReconciliation: vi.fn() }));
const context = { students: [{ id: 's1', name: 'Fictional Ria', age_years: 5, archived_at: null }], batches: [{ id: 'b1', name: 'Clay Club', room: '', monthly_fee_paise: 150000, archived_at: null }], enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }] };
vi.mock('../../src/fees/service', async () => ({
  ...(await vi.importActual<object>('../../src/fees/service')),
  loadFeeContext: async () => context,
  allMonthInvoices: async () => [], loadOverdueInvoices: async () => [], loadOpenDisputes: async () => ({ ids: [], available: true }),
}));
import { FeesScreen } from '../../src/fees/FeesScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const find = (label: string) => (host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null) ?? ([...host.querySelectorAll('[role="button"]')].find(b => b.textContent?.trim() === label) as HTMLElement | undefined) ?? null;
const press = async (label: string) => { const el = find(label); if (!el) throw new Error(`no ${label}`); await act(async () => { el.click(); }); await tick(); };
const pressed = (label: string) => find(label)?.getAttribute('aria-pressed');
async function mount(props: { initialFilter?: 'Overdue' } = {}) {
  await act(async () => { root.render(<FeedbackProvider><FeesScreen {...props} academy={{ id: 'a', timezone: 'Asia/Kolkata', name: 'Fictional Academy' }} owner="o" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); });
  await tick();
}
beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-15T06:00:00Z'));
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
});
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });

describe('QA-PC-006/008 Fees opened from Needs you', () => {
  it('selects the Overdue filter when asked', async () => {
    await mount({ initialFilter: 'Overdue' });
    expect(pressed('Overdue · all months')).toBe('true');
    expect(pressed('All')).toBe('false');
  });
  it('opens on All otherwise', async () => {
    await mount();
    expect(pressed('All')).toBe('true');
  });
});
describe('QA-PC-007 Monthly invoices month (v4 10.2-F1: chips current / next / next+1, next selected)', () => {
  it('opens on next month, names it in words, marks the selected chip unmistakably, and the Confirm text repeats it', async () => {
    await mount();
    await press('Create monthly invoices');
    expect(['Dec', 'Jan', 'Feb'].map(pressed)).toEqual(['false', 'true', 'false']);
    expect(find('Nov')).toBeNull(); // no previous-month chip: no one-tap overdue invoices for last month
    expect(host.querySelector('[data-testid="monthly-month"]')?.textContent).toBe('Invoices for January 2027');
    expect(find('Jan')?.textContent).toBe('✓ Jan'); expect(find('Dec')?.textContent).toBe('Dec');
    await press('Create these invoices');
    expect(document.body.textContent).toContain('1 invoice for January 2027, ₹1,500 in total.');
    expect(document.body.textContent).not.toContain('2027-01');
  });
  it('choosing the current month says December 2026 everywhere', async () => {
    await mount();
    await press('Create monthly invoices');
    await press('Dec');
    expect(pressed('Dec')).toBe('true');
    expect(host.querySelector('[data-testid="monthly-month"]')?.textContent).toBe('Invoices for December 2026');
    await press('Create these invoices');
    expect(document.body.textContent).toContain('1 invoice for December 2026');
  });
  it('tapping the month that is already selected keeps the list (never stuck on Loading)', async () => {
    await mount();
    await press('Create monthly invoices');
    expect(pressed('Jan')).toBe('true');
    await press('Jan');
    expect(host.textContent).not.toContain('Loading invoices for this month');
    expect(find('Create these invoices')).not.toBeNull();
  });
});
