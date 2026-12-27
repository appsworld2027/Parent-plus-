// @vitest-environment happy-dom
// V5 screens: payment settings (v4 view upi setup), fee plan version card, reconciliation (v4 views inv/reverse). Fictional data; service mocked.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const svc = vi.hoisted(() => ({ savePaymentSettings: vi.fn(), loadPaymentSettings: vi.fn(), setFeePlan: vi.fn(), loadReconciliation: vi.fn() }));
vi.mock('../../src/fees/moneyService', () => svc);
vi.mock('expo-crypto', () => ({ randomUUID: () => '00000000-0000-4000-8000-000000000002' }));
import { PaymentSettingsForm, FeePlanVersionCard, ReconciliationCard } from '../../src/fees/MoneyScreens';
import { feePlanInput, settingsInput, reminderChannel } from '../../src/fees/money';
import { reminder } from '../../src/fees/reminder';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { vi.clearAllMocks(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  svc.loadPaymentSettings.mockResolvedValue(null); svc.savePaymentSettings.mockResolvedValue(undefined); svc.setFeePlan.mockResolvedValue(undefined);
  svc.loadReconciliation.mockResolvedValue({ month: '2026-11', expected_paise: 500000, credit_paise: 10000, received_paise: 300000, outstanding_paise: 190000, excess_paise: 25000,
    awaiting_confirmation: [{ claim_id: 'c1', invoice_id: 'i1', claimed_at: '2026-12-01' }], reversed: [{ payment_id: 'p1', invoice_id: 'i2', amount_paise: 50000, reason: 'Wrong amount' }], open_disputes: ['d1'] }); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const show = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await act(async () => {}); };
const btn = (t: string) => [...host.querySelectorAll('[role="button"]')].find(b => b.textContent?.includes(t)) as HTMLElement;
const type = async (label: string, value: string) => { const el = host.querySelector(`[aria-label="${label}"]`) as HTMLInputElement; await act(async () => { const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!; set.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); }); };
describe('rules', () => {
  it('settings need a valid UPI id and a payee name', () => {
    expect(settingsInput('bad', 'Studio').ok).toBe(false); expect(settingsInput('a@b', '  ').ok).toBe(false);
    expect(settingsInput(' coach@examplebank ', ' Fictional Studio ')).toEqual({ ok: true, vpa: 'coach@examplebank', payee: 'Fictional Studio' });
  });
  it('a fee change cannot be backdated, needs an amount above zero and a real date', () => {
    expect(feePlanInput('800', '2026-12-04', '2026-12-05').ok).toBe(false); expect(feePlanInput('0', '2026-12-05', '2026-12-05').ok).toBe(false); expect(feePlanInput('800', '2026-13-45', '2026-12-05').ok).toBe(false);
    const said = (day: string) => { const r = feePlanInput('800', day, '2026-12-05'); return r.ok ? '' : r.message; }; expect(said('2027-02-29')).toBe('There is no such date. Check the day and the month.'); expect(said('2101-01-01')).toBe('That date is too far ahead.'); expect(said('29-02-2027')).toBe('Enter the start date as YYYY-MM-DD.'); // QA-DEF-3503
    expect(feePlanInput('800', '2026-12-05', '2026-12-05')).toEqual({ ok: true, paise: 80000, fromDay: '2026-12-05' });
  });
  it('QA-DEF-6314 a monthly fee above Rs 1,00,000 is refused on the screen, with a plain message; the cap itself is fine', () => {
    const r = feePlanInput('99999999', '2026-12-05', '2026-12-05'); expect(r.ok).toBe(false); expect(!r.ok && r.message).toMatch(/1,00,000/);
    expect(feePlanInput('100000.01', '2026-12-05', '2026-12-05').ok).toBe(false);
    expect(feePlanInput('100000', '2026-12-05', '2026-12-05')).toEqual({ ok: true, paise: 10_000_000, fromDay: '2026-12-05' });
  });
  it('reminder text and channel carry no child progress; no phone number means in-app', () => {
    const inv = { id: 'i', student_name: 'Asha', billing_month: '2026-11-01', due_on: '2026-11-05', balance_paise: 70000, amount_paise: 70000, paid_paise: 0, voided_at: null, excess_paise: 0, test_paise: 0, academy_id: 'a', enrolment_id: 'e', batch_name: 'B', created_at: '', created_by: null, voided_by: null, void_reason: null } as any;
    const r = reminder('Fictional Studio', inv, '2026-12-05'); expect(r).not.toBeNull(); expect(r!.text).not.toMatch(/attend|marks|score|progress|homework|behaviour|absent|grade/i);
    expect(reminderChannel(false)).toBe('in_app'); expect(reminderChannel(true)).toBe('message_link');
  });
});
describe('PaymentSettingsForm', () => {
  it('loads saved values, refuses an invalid id without calling the service, and saves once', async () => {
    svc.loadPaymentSettings.mockResolvedValue({ upi_vpa: 'old@examplebank', payee_name: 'Old' });
    await show(<PaymentSettingsForm academy="a1" />); expect((host.querySelector('[aria-label="UPI id"]') as HTMLInputElement).value).toBe('old@examplebank');
    await type('UPI id', 'nope'); await act(async () => { btn('Save payment details').click(); }); expect(host.textContent).toContain('valid UPI id'); expect(svc.savePaymentSettings).not.toHaveBeenCalled();
    await type('UPI id', 'coach@examplebank'); await type('Name families see', 'Fictional Studio');
    await act(async () => { btn('Save payment details').click(); btn('Save payment details').click(); });
    expect(svc.savePaymentSettings).toHaveBeenCalledTimes(1); expect(svc.savePaymentSettings).toHaveBeenCalledWith('a1', 'coach@examplebank', 'Fictional Studio'); expect(host.textContent).toContain('Saved');
  });
  it('a failed save says so and keeps the typed values', async () => {
    svc.savePaymentSettings.mockRejectedValue(new Error('x')); await show(<PaymentSettingsForm academy="a1" />);
    await type('UPI id', 'coach@examplebank'); await type('Name families see', 'Studio'); await act(async () => { btn('Save payment details').click(); });
    expect(host.textContent).toContain('Not saved'); expect((host.querySelector('[aria-label="UPI id"]') as HTMLInputElement).value).toBe('coach@examplebank');
  });
  const R6E_NETWORK = 'Could not reach the server. Nothing was saved. Try again.';
  const R6E_REFUSED = 'Not saved. Check the details and try again.';
  it.each([
    ['a dropped connection', { message: 'TypeError: Failed to fetch', code: '' }],
    ['a timeout (request budget abort)', { message: 'AbortError: The operation was aborted', code: '' }],
    ['a thrown network error', new TypeError('NetworkError when attempting to fetch resource.')],
  ])('R6 E: %s says the server was not reached and nothing was saved', async (_label, failure) => {
    svc.savePaymentSettings.mockRejectedValue(failure); await show(<PaymentSettingsForm academy="a1" />);
    await type('UPI id', 'coach@examplebank'); await type('Name families see', 'Studio'); await act(async () => { btn('Save payment details').click(); });
    expect(host.textContent).toContain(R6E_NETWORK); expect(host.textContent).not.toContain(R6E_REFUSED);
    expect((host.querySelector('[aria-label="UPI id"]') as HTMLInputElement).value).toBe('coach@examplebank');
  });
  it.each([
    ['a validation refusal', { message: 'Enter a valid UPI id', code: '22023' }],
    ['a permission refusal', { message: 'permission denied', code: '42501' }],
  ])('R6 E: %s keeps "check the details"', async (_label, failure) => {
    svc.savePaymentSettings.mockRejectedValue(failure); await show(<PaymentSettingsForm academy="a1" />);
    await type('UPI id', 'coach@examplebank'); await type('Name families see', 'Studio'); await act(async () => { btn('Save payment details').click(); });
    expect(host.textContent).toContain(R6E_REFUSED); expect(host.textContent).not.toContain(R6E_NETWORK);
  });
});
describe('FeePlanVersionCard', () => {
  const batches = [{ id: 'b1', name: 'Pottery', monthly_fee_paise: 70000 }];
  it('shows the current fee, refuses a backdated start, and sends one request in paise', async () => {
    const changed = vi.fn(); await show(<FeePlanVersionCard academy="a1" batches={batches as any} today="2026-12-05" onChanged={changed} />); expect(host.textContent).toContain('₹700');
    await type('New monthly fee in rupees', '800'); await type('Starts on (YYYY-MM-DD)', '2026-12-01'); await act(async () => { btn('Save new fee').click(); });
    expect(host.textContent).toContain('starts today or later'); expect(svc.setFeePlan).not.toHaveBeenCalled();
    await type('Starts on (YYYY-MM-DD)', '2026-12-10'); await act(async () => { btn('Save new fee').click(); btn('Save new fee').click(); });
    expect(svc.setFeePlan).toHaveBeenCalledTimes(1); expect(svc.setFeePlan).toHaveBeenCalledWith('a1', 'b1', 80000, '2026-12-10', expect.any(String)); expect(changed).toHaveBeenCalled(); expect(host.textContent).toContain('Past invoices are not changed');
  });
  it('no batches shows an honest empty line', async () => { await show(<FeePlanVersionCard academy="a1" batches={[]} today="2026-12-05" onChanged={() => {}} />); expect(host.textContent).toContain('Add a batch'); });
});
describe('ReconciliationCard', () => {
  it('lists expected vs received first and the mismatches separately, and asks for the follow-up through the callback', async () => {
    const onFollowup = vi.fn(); await show(<ReconciliationCard academy="a1" month="2026-11" onOpenInvoice={onFollowup} />);
    const t = host.textContent ?? ''; expect(t).toContain('Expected'); expect(t).toContain('₹5,000'); expect(t).toContain('Still to collect'); expect(t).toContain('1 family says paid'); expect(t).toContain('1 receipt reversed'); expect(t).toContain('1 open dispute'); expect(t).toContain('Received above the fee: ₹250'); expect(t).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}/);
    expect(t.indexOf('Expected')).toBeLessThan(t.indexOf('family says paid'));
    await act(async () => { btn('Open paid claim 1 of 1').click(); }); expect(onFollowup).toHaveBeenCalledWith('i1');
  });
  it('a failed load shows a retry, never zeros', async () => {
    svc.loadReconciliation.mockRejectedValue(new Error('x')); await show(<ReconciliationCard academy="a1" month="2026-11" onOpenInvoice={() => {}} />);
    expect(host.textContent).toContain('could not be loaded'); expect(host.textContent).not.toContain('₹0'); expect(btn('Retry')).toBeTruthy();
  });
});
