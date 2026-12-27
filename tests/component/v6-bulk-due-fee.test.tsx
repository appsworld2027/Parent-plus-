// @vitest-environment happy-dom
// "Create these invoices" while a planned fee waits for its day: without an answer nobody knows today's fee, so nothing is billed (P281, P308). Services are mocked; data is fictional.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const h = vi.hoisted(() => ({ due: null as any, read: null as any, billed: [] as number[], fee: 150000, here: true, reading: null as any }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/fees/MoneyPanel', () => ({ MoneyPanel: () => null }));
vi.mock('../../src/fees/moneyService', () => ({ addFeeFollowup: vi.fn(), applyDueFeePlans: async () => { await h.reading; if (h.due) throw h.due; h.fee = 200000; }, recordReminder: vi.fn(), setFeePlan: vi.fn(), loadPaymentSettings: async () => null, savePaymentSettings: vi.fn(), loadReconciliation: vi.fn() }));
vi.mock('../../src/fees/service', async () => ({
  ...(await vi.importActual<object>('../../src/fees/service')), executeFee: async (_: string, o: any) => { h.billed.push(o.amount); },
  loadFeeContext: async () => { if (h.read) throw h.read; return { students: [{ id: 's1', name: 'Fictional Ria', age_years: 5, archived_at: null }], batches: [{ id: 'b1', name: 'Clay Club', room: '', monthly_fee_paise: h.fee, archived_at: null }], enrolments: [{ id: 'e1', student_id: 's1', batch_id: 'b1', starts_on: '2026-10-01', ends_on: null }] }; },
  allMonthInvoices: async () => [], loadOverdueInvoices: async () => [], loadOpenDisputes: async () => ({ ids: [], available: true }),
}));
import { FeesScreen } from '../../src/fees/FeesScreen';
import { ActionFeedback, FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const press = async (label: string) => { const el = [...document.body.querySelectorAll<HTMLElement>('[role="button"]')].find(b => b.getAttribute('aria-label') === label || b.textContent?.trim() === label); if (!el) throw new Error(`no ${label}`); await act(async () => { el.click(); }); await tick(); };
beforeEach(async () => {
  Object.assign(h, { due: null, read: null, billed: [], fee: 150000, here: true, reading: null }); vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(new Date('2026-12-15T06:00:00Z')); document.body.innerHTML = ''; host = document.body.appendChild(document.createElement('div')); root = createRoot(host);
  await act(async () => { root.render(<FeedbackProvider><ActionFeedback /><FeesScreen academy={{ id: 'a', timezone: 'Asia/Kolkata', name: 'Fictional Academy' }} owner="o" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} still={() => () => h.here} /></FeedbackProvider>); }); await tick();
  await press('Create monthly invoices'); await press('Create these invoices');
});
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });

it('the fee whose day has come is billed', async () => { await press('Confirm fee save'); expect(h.billed).toEqual([200000]); });
it('no answer: nothing is billed, the owner reads it, and can press again', async () => {
  h.due = new TypeError('Failed to fetch'); await press('Confirm fee save'); expect(h.billed).toEqual([]); expect(document.body.textContent).toContain('Could not reach the server. Nothing was saved. Try again.'); h.due = null; await press('Create these invoices'); await press('Confirm fee save'); expect(h.billed).toEqual([200000]);
});
it('in force, but the new fees cannot be read: nothing is billed', async () => { h.read = new TypeError('Failed to fetch'); await press('Confirm fee save'); expect(h.billed).toEqual([]); expect(document.body.textContent).toContain('Could not reach the server.'); });
it.each(['42501', 'PGRST202'])('a server that has no plans, or refuses this person (%s): billed as the fees stand', async code => { h.due = { code, message: 'x' }; await press('Confirm fee save'); expect(h.billed).toEqual([150000]); });
it('the coach is asked "Leave without saving?", or has left, while the fees are read: nothing is billed, and it can be pressed again (QA-DEF-14951)', async () => {
  let read!: () => void; h.reading = new Promise<void>(done => { read = done; }); await press('Confirm fee save'); h.here = false; await act(async () => { read(); }); await tick(); expect(h.billed).toEqual([]); h.here = true; await press('Create these invoices'); await press('Confirm fee save'); expect(h.billed).toEqual([200000]);
});
