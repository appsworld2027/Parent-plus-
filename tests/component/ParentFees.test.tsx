// @vitest-environment happy-dom
// QA-DEF-2001 (S2, P117): the parent sees the child's open invoices, the coach's UPI link and "I have paid" (S-29 parent leg, V4 `upi`).
// Fictional data. Rules: only the selected child's invoices (active link); "I have paid" only sends a claim, never marks paid; no money moves.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
let uuid = 0;
vi.mock('expo-crypto', () => ({ randomUUID: () => `uuid-${++uuid}` }));
import { ParentFees, FEES_TITLE } from '../../src/parent/ParentFees';
import { loadParentInvoices } from '../../src/parent/fees';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const link = (n: number, active = true) => ({ id: `l${n}`, academy_id: `a${n}`, student_id: `s${n}`, child_id: 'c1', active, academy_name: `Fictional Studio ${n}`, student_name: 'Coach record' });
const inv = (n: number, extra: Record<string, unknown> = {}) => ({ invoice_id: `i${n}`, student_id: `s${n}`, academy_id: `a${n}`, academy_name: `Fictional Studio ${n}`, billing_month: '2026-12-01', due_on: '2026-12-10', balance_paise: 150000, open_claim: false, ...extra });
const target = (n: number, extra: Record<string, unknown> = {}) => ({ invoice_id: `i${n}`, amount_paise: 150000, vpa: 'coach@examplebank', payee: 'Fictional Studio', note: 'Clay 2026-12', open_claim: false, ...extra });
type Reply = { data: unknown; error: unknown };
function client(replies: Record<string, Reply | ((args: any) => Reply)>) {
  const calls: { fn: string; args: any }[] = [];
  return { calls, rpc(fn: string, args?: any) { calls.push({ fn, args }); const r = replies[fn]; return Promise.resolve(typeof r === 'function' ? r(args) : r ?? { data: null, error: { message: 'no' } }); } };
}
const flush = async () => { await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const show = async (props: Parameters<typeof ParentFees>[0]) => { await act(async () => { root.render(<ParentFees {...props} />); }); await flush(); await flush(); };
const button = (label: string) => [...host.querySelectorAll('[role="button"]')].find(b => b.textContent?.trim() === label) as HTMLElement | undefined;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });

describe('loadParentInvoices', () => {
  it('keeps only invoices that match an ACTIVE link of the selected child (defence in depth)', async () => {
    const c = client({ list_parent_fee_invoices: { data: [inv(1), inv(2), inv(9)], error: null } });
    const out = await loadParentInvoices(c as never, [link(1), link(2, false)]);
    expect(out!.map(i => i.invoice_id)).toEqual(['i1']);
  });
  it('drops malformed rows (negative or non-integer amounts, missing ids)', async () => {
    const c = client({ list_parent_fee_invoices: { data: [inv(1, { balance_paise: -5 }), inv(1, { balance_paise: 1.5 }), inv(1, { invoice_id: '' }), inv(1)], error: null } });
    expect((await loadParentInvoices(c as never, [link(1)]))!.length).toBe(1);
  });
  it('with no active link asks nothing', async () => {
    const c = client({});
    expect(await loadParentInvoices(c as never, [link(1, false)])).toEqual([]);
    expect(c.calls).toEqual([]);
  });
  it('a read failure throws; a function not installed yet returns null (section hidden)', async () => {
    await expect(loadParentInvoices(client({ list_parent_fee_invoices: { data: null, error: { code: '500' } } }) as never, [link(1)])).rejects.toThrow();
    expect(await loadParentInvoices(client({ list_parent_fee_invoices: { data: null, error: { code: 'PGRST202' } } }) as never, [link(1)])).toBeNull();
  });
});

describe('ParentFees', () => {
  it('shows the open invoice with month, amount and due date, then the UPI link and "I have paid" after Pay', async () => {
    const c = client({ list_parent_fee_invoices: { data: [inv(1)], error: null }, get_fee_payment_target: { data: target(1), error: null } });
    await show({ client: c as never, links: [link(1)], childName: 'Ria' });
    expect(host.textContent).toContain(FEES_TITLE);
    expect(host.textContent).toContain('December 2026');
    expect(host.textContent).toContain('₹1,500');
    expect(host.textContent).toContain('Fictional Studio 1');
    await act(async () => { button('Pay ₹1,500 by UPI')!.click(); }); await flush();
    expect(c.calls.find(x => x.fn === 'get_fee_payment_target')?.args).toEqual({ target_invoice: 'i1' });
    expect(host.textContent).not.toContain('upi://'); // QA-DEF-6435: no raw link text
    expect(host.textContent).toContain('coach@examplebank'); expect(host.textContent).toContain('Fictional Studio');
    expect(button('Pay ₹1,500 in your UPI app')).toBeTruthy();
    expect(button('I have paid')).toBeTruthy();
  });
  it('"I have paid" sends one claim with the same request id on retry and says the coach will confirm; nothing is marked paid', async () => {
    let fail = true;
    const c = client({ list_parent_fee_invoices: { data: [inv(1)], error: null }, get_fee_payment_target: { data: target(1), error: null },
      claim_fee_paid: () => { if (fail) { fail = false; return { data: null, error: { message: 'offline' } }; } return { data: 'k1', error: null }; } });
    await show({ client: c as never, links: [link(1)], childName: 'Ria' });
    await act(async () => { button('Pay ₹1,500 by UPI')!.click(); }); await flush();
    await act(async () => { button('I have paid')!.click(); }); await flush();
    expect(host.textContent).toContain('Not saved');
    await act(async () => { button('I have paid')!.click(); }); await flush();
    const claims = c.calls.filter(x => x.fn === 'claim_fee_paid');
    expect(claims.length).toBe(2);
    expect(claims[0].args.target_invoice).toBe('i1');
    expect(claims[1].args.claim_request).toBe(claims[0].args.claim_request);
    expect(host.textContent).toContain('The coach will check and confirm');
    expect(host.textContent).not.toMatch(/\bPaid\b(?! by)/);
    expect(c.calls.map(x => x.fn)).not.toContain('confirm_upi_claim');
  });
  it('"Open UPI app" hands the plain upi:// link to the phone (the app itself moves no money)', async () => {
    const { Linking } = await import('react-native');
    const open = vi.spyOn(Linking, 'openURL').mockResolvedValue(true as never);
    const c = client({ list_parent_fee_invoices: { data: [inv(1)], error: null }, get_fee_payment_target: { data: target(1), error: null } });
    await show({ client: c as never, links: [link(1)], childName: 'Ria' });
    await act(async () => { button('Pay ₹1,500 by UPI')!.click(); }); await flush();
    await act(async () => { button('Pay ₹1,500 in your UPI app')!.click(); });
    expect(open).toHaveBeenCalledWith(expect.stringMatching(/^upi:\/\/pay\?pa=coach%40examplebank&.*am=1500\.00/));
    open.mockRestore();
  });
  it('an invoice the parent already said is paid shows "waiting for the coach", not a second claim button', async () => {
    const c = client({ list_parent_fee_invoices: { data: [inv(1, { open_claim: true })], error: null } });
    await show({ client: c as never, links: [link(1)], childName: 'Ria' });
    expect(host.textContent).toContain('You said this is paid. Waiting for the coach to confirm.');
    expect(button('Pay ₹1,500 by UPI')).toBeUndefined();
  });
  it('nothing due: an honest empty line', async () => {
    await show({ client: client({ list_parent_fee_invoices: { data: [], error: null } }) as never, links: [link(1)], childName: 'Ria' });
    expect(host.textContent).toContain('Nothing is due for Ria.');
  });
  it('a load failure shows a retry, never a silent empty', async () => {
    let ok = false;
    const c = client({ list_parent_fee_invoices: () => ok ? { data: [inv(1)], error: null } : { data: null, error: { code: '500' } } });
    await show({ client: c as never, links: [link(1)], childName: 'Ria' });
    expect(host.textContent).toContain('Fees could not be loaded.');
    ok = true; await act(async () => { button('Retry fees')!.click(); }); await flush();
    expect(host.textContent).toContain('₹1,500');
  });
  it('payment details that fail to load say so and keep the claim button hidden', async () => {
    const c = client({ list_parent_fee_invoices: { data: [inv(1)], error: null }, get_fee_payment_target: { data: null, error: { message: 'x' } } });
    await show({ client: c as never, links: [link(1)], childName: 'Ria' });
    await act(async () => { button('Pay ₹1,500 by UPI')!.click(); }); await flush();
    expect(host.textContent).toContain('Payment details could not be loaded.');
    expect(button('I have paid')).toBeUndefined();
  });
  it('renders nothing when the fee function is not installed yet', async () => {
    await show({ client: client({ list_parent_fee_invoices: { data: null, error: { code: 'PGRST202' } } }) as never, links: [link(1)], childName: 'Ria' });
    expect(host.textContent).toBe('');
  });
});
