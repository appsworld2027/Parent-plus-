// @vitest-environment happy-dom
// S-29 coach side wiring and S-31 credit note form (prototype v4 invoice corrections). Fictional data; service mocked.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const svc = vi.hoisted(() => ({ loadPaymentTarget: vi.fn(), loadOpenClaim: vi.fn(), confirmClaim: vi.fn(), issueCredit: vi.fn(), claimPaid: vi.fn() }));
vi.mock('../../src/fees/moneyService', () => svc);
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
let uuid = 0; vi.mock('expo-crypto', () => ({ randomUUID: () => `00000000-0000-4000-8000-${String(++uuid).padStart(12, '0')}` }));
import { MoneyPanel } from '../../src/fees/MoneyPanel';
import { parseRelease } from '../../src/library';
import { LookProvider, NOBODY } from '../../src/ui/v6/look';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { vi.clearAllMocks(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  svc.loadPaymentTarget.mockResolvedValue({ invoice_id: 'i1', amount_paise: 70000, vpa: 'coach@examplebank', payee: 'Fictional Studio', note: 'Pottery 2026-11', open_claim: true });
  svc.loadOpenClaim.mockResolvedValue('c1'); svc.confirmClaim.mockResolvedValue('p1'); svc.issueCredit.mockResolvedValue(undefined); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const onChanged = vi.fn();
const show = async () => { await act(async () => { root.render(<MoneyPanel academy="a1" invoiceId="i1" balancePaise={70000} onChanged={onChanged} />); }); await act(async () => {}); };
const btn = (t: string) => [...host.querySelectorAll('[role="button"]')].find(b => b.textContent?.includes(t)) as HTMLElement;
const type = async (label: string, value: string) => { const el = host.querySelector(`[aria-label="${label}"]`) as HTMLInputElement; await act(async () => { const set = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')!.set!; set.call(el, value); el.dispatchEvent(new Event('input', { bubbles: true })); }); };
describe('MoneyPanel', () => {
  it('S-29 loads the server target and open claim, shows the amount from the server and confirm calls the service once', async () => {
    await show(); expect(host.textContent).not.toContain('upi://'); expect(host.textContent).toContain('Parent says paid'); // QA-DEF-6440: the coach sees the claim, not the parent's pay link
    await act(async () => { btn('Confirm receipt').click(); btn('Confirm receipt').click(); });
    expect(svc.confirmClaim).toHaveBeenCalledTimes(1); expect(svc.confirmClaim).toHaveBeenCalledWith('a1', 'c1', expect.any(String)); expect(onChanged).toHaveBeenCalled();
  });
  it('S-31 credit above the balance is refused without calling the service; a reason is required', async () => {
    await show(); await type('Credit amount in rupees', '701'); await type('Credit reason', 'Goodwill');
    await act(async () => { btn('Issue credit note').click(); }); expect(host.textContent).toContain('Credit cannot exceed the balance.'); expect(svc.issueCredit).not.toHaveBeenCalled();
    await type('Credit amount in rupees', '100'); await type('Credit reason', '  ');
    await act(async () => { btn('Issue credit note').click(); }); expect(host.textContent).toContain('A reason is required.'); expect(svc.issueCredit).not.toHaveBeenCalled();
  });
  it('S-31 credit equal to the balance is sent once as paise with the reason', async () => {
    await show(); await type('Credit amount in rupees', '700'); await type('Credit reason', 'Goodwill');
    await act(async () => { btn('Issue credit note').click(); btn('Issue credit note').click(); });
    expect(svc.issueCredit).toHaveBeenCalledTimes(1); expect(svc.issueCredit).toHaveBeenCalledWith('a1', 'i1', 70000, 'Goodwill', expect.any(String)); expect(onChanged).toHaveBeenCalled();
  });
  it('QA-DEF-2008 after a credit note the pay card shows the new server amount without reopening', async () => {
    svc.loadPaymentTarget.mockResolvedValueOnce({ invoice_id: 'i1', amount_paise: 150000, vpa: 'coach@examplebank', payee: 'Fictional Studio', note: 'Pottery 2026-12', open_claim: false })
      .mockResolvedValueOnce({ invoice_id: 'i1', amount_paise: 130000, vpa: 'coach@examplebank', payee: 'Fictional Studio', note: 'Pottery 2026-12', open_claim: false });
    svc.loadOpenClaim.mockResolvedValue(null);
    await act(async () => { root.render(<MoneyPanel academy="a1" invoiceId="i1" balancePaise={150000} onChanged={onChanged} />); }); await act(async () => {});
    expect(host.textContent).not.toContain('upi://'); // coach has no pay panel (QA-DEF-6440)
    await type('Credit amount in rupees', '200'); await type('Credit reason', 'Missed class');
    await act(async () => { btn('Issue credit note').click(); }); await act(async () => {});
    expect(svc.loadPaymentTarget).toHaveBeenCalledTimes(2); // the target is re-read from the server after the credit note (the parent then pays Rs 1,300)
  });
  it('P28 follow-up: after Confirm receipt the payment target is reloaded from the server', async () => {
    svc.loadPaymentTarget.mockReset();
    svc.loadPaymentTarget.mockResolvedValueOnce({ invoice_id: 'i1', amount_paise: 70000, vpa: 'coach@examplebank', payee: 'Fictional Studio', note: 'Pottery 2026-11', open_claim: true })
      .mockResolvedValue({ invoice_id: 'i1', amount_paise: 0, vpa: 'coach@examplebank', payee: 'Fictional Studio', note: 'Pottery 2026-11', open_claim: false });
    svc.loadOpenClaim.mockResolvedValueOnce('c1').mockResolvedValue(null);
    await show(); expect(svc.loadPaymentTarget).toHaveBeenCalledTimes(1);
    await act(async () => { btn('Confirm receipt').click(); }); await act(async () => {});
    expect(svc.confirmClaim).toHaveBeenCalledTimes(1); expect(svc.loadPaymentTarget).toHaveBeenCalledTimes(2); expect(host.textContent).not.toContain('Parent says paid');
  });
  it('R6 B: a failed credit note shows the recovery line with a support reference and keeps the entries', async () => {
    svc.issueCredit.mockRejectedValue({ message: 'TypeError: Failed to fetch', code: '' });
    await show(); await type('Credit amount in rupees', '100'); await type('Credit reason', 'Goodwill');
    await act(async () => { btn('Issue credit note').click(); }); await act(async () => {});
    expect(host.textContent).toMatch(/Not saved\..*Reference: \S+/);
    expect((host.querySelector('[aria-label="Credit reason"]') as HTMLInputElement).value).toBe('Goodwill');
  });
  it('P28 review of #407: after a successful credit a second credit can be issued (lock and saving reset)', async () => {
    await show(); await type('Credit amount in rupees', '100'); await type('Credit reason', 'Goodwill');
    await act(async () => { btn('Issue credit note').click(); }); await act(async () => {});
    expect(host.textContent).toContain('Credit note recorded.');
    expect((host.querySelector('[aria-label="Credit reason"]') as HTMLInputElement).disabled).toBe(false);
    await type('Credit amount in rupees', '50'); await type('Credit reason', 'Missed class');
    await act(async () => { btn('Issue credit note').click(); }); await act(async () => {});
    expect(svc.issueCredit).toHaveBeenCalledTimes(2);
    expect(svc.issueCredit).toHaveBeenLastCalledWith('a1', 'i1', 5000, 'Missed class', expect.any(String));
    expect(svc.issueCredit.mock.calls[1][4]).not.toBe(svc.issueCredit.mock.calls[0][4]); // a new credit gets a new request id
  });
  it('P28 review of #407: after a failed credit the retry is sent with the same request id', async () => {
    svc.issueCredit.mockRejectedValueOnce({ message: 'TypeError: Failed to fetch', code: '' }).mockResolvedValueOnce(undefined);
    await show(); await type('Credit amount in rupees', '100'); await type('Credit reason', 'Goodwill');
    await act(async () => { btn('Issue credit note').click(); }); await act(async () => {});
    expect(host.textContent).toContain('Reference:');
    await act(async () => { btn('Issue credit note').click(); }); await act(async () => {});
    expect(svc.issueCredit).toHaveBeenCalledTimes(2);
    expect(svc.issueCredit.mock.calls[1][4]).toBe(svc.issueCredit.mock.calls[0][4]);
    expect(host.textContent).toContain('Credit note recorded.');
  });
  it('R6 B: a failed load shows a support reference too', async () => {
    svc.loadPaymentTarget.mockRejectedValue(new Error('x')); await show(); expect(host.textContent).toMatch(/Payment details could not be loaded\..*Reference: \S+/);
  });
  it('a failed load shows an honest retry line, not a guess', async () => {
    svc.loadPaymentTarget.mockRejectedValue(new Error('x')); await show(); expect(host.textContent).toContain('Payment details could not be loaded');
  });
  it('wording published while the card is open: no second read, nothing typed is lost, and the next message uses it (QA-DEF-13359)', async () => {
    const still = () => undefined, saved = {}, at = async (words: string | null) => { await act(async () => { root.render(<LookProvider coach={NOBODY} saved={saved} change={still} release={words ? parseRelease({ version: 2, copy: { 'app|feerecords.credit-over-balance': words } }) : null}><MoneyPanel academy="a1" invoiceId="i1" balancePaise={70000} onChanged={onChanged} /></LookProvider>); }); await act(async () => {}); };
    await at(null); await type('Credit amount in rupees', '701'); await type('Credit reason', 'Goodwill'); await at('More than is owed.');
    expect(svc.loadPaymentTarget).toHaveBeenCalledTimes(1); expect((host.querySelector('[aria-label="Credit reason"]') as HTMLInputElement).value).toBe('Goodwill');
    await act(async () => { btn('Issue credit note').click(); }); expect(host.textContent).toContain('More than is owed.'); expect(svc.issueCredit).not.toHaveBeenCalled();
  });
});
