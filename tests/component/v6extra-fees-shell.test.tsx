// @vitest-environment happy-dom
// V6-XSC-32 to 37 in the shell: who may open the fee records, one receipt saved once, a pending save sent again unchanged, and leaving with unsaved or half-saved work.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const w = vi.hoisted(() => ({ auth: { academy: { id: 'a', name: 'Fictional Academy', timezone: 'Asia/Kolkata', role: 'owner' } as object | null, session: { user: { id: 'o' } } }, execute: vi.fn(), reads: vi.fn(), store: {} as Record<string, string>, hardware: [] as (() => boolean)[] }));
vi.mock('react-native', async actual => ({ ...await actual<object>(), BackHandler: { addEventListener: (_: string, f: () => boolean) => { w.hardware.push(f); return { remove: () => { w.hardware = w.hardware.filter(x => x !== f); } }; } } }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => w.auth }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async (k: string) => w.store[k] ?? null, setItem: async (k: string, v: string) => { w.store[k] = v; }, removeItem: async (k: string) => { delete w.store[k]; } } }));
vi.mock('../../src/fees/moneyService', () => ({ addFeeFollowup: vi.fn(), applyDueFeePlans: vi.fn(), recordReminder: vi.fn(), setFeePlan: vi.fn(), loadPaymentSettings: async () => null, savePaymentSettings: vi.fn(), loadReconciliation: vi.fn(), loadPaymentTarget: async () => null, loadOpenClaim: async () => null, confirmClaim: vi.fn(), claimPaid: vi.fn(), issueCredit: vi.fn() }));
const invoice = { id: 'i1', academy_id: 'a', enrolment_id: 'e1', billing_month: '2026-11-01', due_on: '2030-11-10', amount_paise: 50000, paid_paise: 0, balance_paise: 50000, excess_paise: 0, test_paise: 0, student_name: 'Fictional Ria', batch_name: 'Clay Club', created_at: '2026-11-01T00:00:00Z', created_by: 'o', voided_at: null, voided_by: null, void_reason: null };
vi.mock('../../src/fees/service', async actual => ({ ...await actual<object>(), executeFee: w.execute, getInvoice: async () => ({ invoice, payments: [] }),
  loadFeeContext: async () => { w.reads(); return { students: [], batches: [], enrolments: [] }; }, allMonthInvoices: async () => { w.reads(); return [invoice]; }, loadOverdueInvoices: async () => { w.reads(); return []; }, loadOpenDisputes: async () => { w.reads(); return { ids: [], available: true }; } }));
import { ShellContext, type Shell } from '../../src/v6/shell/context';
import { FeeRecords } from '../../src/v6/extra/FeeRecords';
import { MORE } from '../../src/v6/more';
import { SAVE_WAIT_MESSAGE } from '../../src/ui/saveGuard';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const shell = { route: null, params: {}, back: vi.fn(), tab: vi.fn(), toast: vi.fn(), hold: vi.fn(), go: vi.fn(), replace: vi.fn(), earlier: vi.fn(), waiting: false, setWaiting: vi.fn() } as unknown as Shell & Record<'back' | 'tab' | 'toast' | 'hold', ReturnType<typeof vi.fn>>;
const tick = async () => { for (let i = 0; i < 14; i++) await act(async () => { await Promise.resolve(); }); };
const find = (l: string) => [...document.querySelectorAll<HTMLElement>('[aria-label]')].reverse().find(e => e.getAttribute('aria-label') === l);
const press = async (l: string, times = 1) => { const e = find(l); if (!e) throw new Error(`no ${l}`); await act(async () => { for (let i = 0; i < times; i++) e.click(); }); await tick(); };
const type = async (l: string, v: string) => { const e = find(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const mount = async () => { await act(async () => { root.render(<FeedbackProvider><ShellContext.Provider value={shell}><FeeRecords params={{}} /></ShellContext.Provider></FeedbackProvider>); }); await tick(); };
const as = (role: string) => { w.auth = { ...w.auth, academy: { id: 'a', name: 'Fictional Academy', timezone: 'Asia/Kolkata', role } }; };
const KEY = 'parentplus.coach.fee-pending.v1.o.a', receipt = async () => { await press('Open invoice for Fictional Ria'); await press('Record manual payment'); await type('Amount received (₹)', '500'); };
beforeEach(() => { vi.clearAllMocks(); w.execute.mockReset(); w.store = {}; w.hardware = []; as('owner'); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

it('is what the shell opens for the earlier Fees screen', () => { expect(MORE.Fees).toBe(FeeRecords); });
for (const role of ['coach', 'something-new']) it(`a ${role} sees no fee and nothing is asked for`, async () => {
  as(role); await mount(); expect(host.textContent).toContain('Only the academy owner sees fees'); expect(host.textContent).not.toContain('₹500'); expect(w.reads).not.toHaveBeenCalled(); await press('Back'); expect(shell.back).toHaveBeenCalledTimes(1);
});
it('an admin sees the records, as before', async () => { as('admin'); await mount(); expect(find('Open invoice for Fictional Ria')).toBeTruthy(); });
it('a double tap on Save receipt sends one request, and the entries are no longer unsaved', async () => {
  w.execute.mockResolvedValue('i1'); await mount(); await receipt(); expect(shell.hold).toHaveBeenLastCalledWith(true);
  await press('Save receipt', 2); expect(w.execute).toHaveBeenCalledTimes(1);
  expect(w.execute).toHaveBeenCalledWith('a', { kind: 'payment', id: 'new-uuid', invoice: 'i1', amount: 50000, date: expect.any(String), method: 'cash', reference: '' });
  expect(shell.hold).toHaveBeenLastCalledWith(false); expect(w.store[KEY]).toBeUndefined();
});
it('while a receipt is being saved nobody leaves: not by Back, the bottom bar or the phone’s own Back', async () => {
  let done = (_: string) => {}; w.execute.mockReturnValue(new Promise<string>(r => { done = r; })); await mount(); await receipt(); await press('Save receipt');
  await press('Back'); await act(async () => { ([...host.querySelectorAll('[role="tab"],[role="button"]')].find(b => b.textContent?.includes('Today')) as HTMLElement).click(); }); expect(w.hardware.at(-1)!()).toBe(true);
  expect(shell.back).not.toHaveBeenCalled(); expect(shell.tab).not.toHaveBeenCalled(); expect(shell.toast.mock.calls).toEqual([[SAVE_WAIT_MESSAGE], [SAVE_WAIT_MESSAGE], [SAVE_WAIT_MESSAGE]]);
  await act(async () => { done('i1'); }); await tick(); await press('Back'); expect(shell.back).toHaveBeenCalledTimes(1); expect(w.hardware).toEqual([]);
});
it('a save without an answer is kept and sent again word for word; until then nothing else can be saved', async () => {
  w.execute.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce('i1'); await mount(); await receipt(); await press('Save receipt');
  expect(host.querySelector('[data-testid="fee-pending"]')?.textContent).toContain('Retry this exact request before adding another.'); expect(find('Save receipt')?.getAttribute('aria-disabled')).toBe('true'); expect(w.store[KEY]).toContain('new-uuid');
  await press('Retry pending fee save'); expect(w.execute).toHaveBeenCalledTimes(2); expect(w.execute.mock.calls[1]).toEqual(w.execute.mock.calls[0]); expect(host.querySelector('[data-testid="fee-pending"]')).toBeNull();
});
it('unsaved entries are kept when the coach says so, and dropped only after the question', async () => {
  await mount(); await receipt(); await press('Cancel fee entry'); expect(document.body.textContent).toContain('Discard unsaved fee entries?');
  await press('Keep editing'); expect((find('Amount received (₹)') as HTMLInputElement).value).toBe('500');
  await press('Cancel fee entry'); await press('Discard fee entries'); expect(find('Amount received (₹)')).toBeUndefined(); expect(shell.hold).toHaveBeenLastCalledWith(false); expect(w.execute).not.toHaveBeenCalled();
});
