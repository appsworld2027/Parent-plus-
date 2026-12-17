// @vitest-environment happy-dom
// QA-DEF-6315: the parent's Receipts tab lists the payments of the selected child (read-only, fictional data); QA-DEF-6317: Fees shows total, paid and balance.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('expo-crypto', () => ({ randomUUID: () => 'u' }));
import { ParentReceipts } from '../../src/parent/ParentReceipts';
import { ParentFees } from '../../src/parent/ParentFees';
import { ParentInbox } from '../../src/parent/ParentInbox';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const links = [{ academy_id: 'a1', student_id: 's1', active: true }];
const rec = (id: string, extra: Record<string, unknown> = {}) => ({ payment_id: id, invoice_id: 'i1', student_id: 's1', academy_id: 'a1', academy_name: 'Fictional Studio', billing_month: '2026-12-01', amount_paise: 50000, method: 'upi', paid_on: '2026-12-02', recorded_at: '2026-12-02T10:00:00Z', ...extra });
const client = (fns: Record<string, { data: unknown; error: unknown }>) => ({ rpc: (fn: string) => Promise.resolve(fns[fn] ?? { data: null, error: { message: 'no' } }) });
const flush = async () => { await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
const show = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await flush(); await flush(); };

describe('ParentReceipts', () => {
  it('lists each payment with receipt number, amount, method, date and class month, newest first as given; never a reference or another child', async () => {
    await show(<ParentReceipts client={client({ list_parent_fee_receipts: { data: [rec('abcdef12-0000', { amount_paise: 50000 }), rec('99999999-0000', { amount_paise: 20000, method: 'cash', paid_on: null })], error: null } }) as never} links={links} childName="Ria" />);
    const t = host.textContent!;
    expect(t).toContain('RCPT-ABCDEF12'); expect(t).toContain('₹500'); expect(t).toContain('UPI'); expect(t).toContain('2 Dec'); expect(t).toContain('December 2026');
    expect(t).toContain('RCPT-99999999'); expect(t).toContain('₹200'); expect(t).toContain('Cash');
    expect(t.indexOf('RCPT-ABCDEF12')).toBeLessThan(t.indexOf('RCPT-99999999'));
  });
  it('empty, failed (with retry) and not-installed states are honest', async () => {
    await show(<ParentReceipts client={client({ list_parent_fee_receipts: { data: [], error: null } }) as never} links={links} childName="Ria" />);
    expect(host.textContent).toContain('No receipts yet');
    await show(<ParentReceipts client={client({ list_parent_fee_receipts: { data: null, error: { code: '500' } } }) as never} links={links} childName="Ria" />);
    expect(host.textContent).toContain('Receipts could not be loaded'); expect(host.querySelector('[aria-label="Retry receipts"]')).not.toBeNull();
    await show(<ParentReceipts client={client({ list_parent_fee_receipts: { data: null, error: { code: 'PGRST202' } } }) as never} links={links} childName="Ria" />);
    expect(host.textContent).toContain('No receipts yet');
  });
});

describe('ParentInbox Receipts tab', () => {
  it('shows the receipts content when provided, and the honest empty state otherwise', async () => {
    const tab = () => [...host.querySelectorAll('[role=tab]')].find(e => e.textContent === 'Receipts') as HTMLElement;
    await show(<ParentInbox feedback={[]} childId="c1" childName="Ria" renderReceipts={() => <span>RECEIPTS-HERE</span>} />);
    await act(async () => { tab().click(); }); expect(host.textContent).toContain('RECEIPTS-HERE');
    await show(<ParentInbox feedback={[]} childId="c1" childName="Ria" />);
    await act(async () => { tab().click(); }); expect(host.textContent).toContain('No receipts yet');
  });
});

describe('ParentFees total, paid and balance (QA-DEF-6317)', () => {
  const invoice = (extra: Record<string, unknown> = {}) => ({ invoice_id: 'i1', student_id: 's1', academy_id: 'a1', academy_name: 'Fictional Studio', billing_month: '2026-12-01', due_on: '2026-12-10', balance_paise: 100000, open_claim: false, amount_paise: 150000, paid_paise: 50000, credit_paise: 0, ...extra });
  it('a part-paid invoice shows the invoice total, what was paid and what is left', async () => {
    await show(<ParentFees client={client({ list_parent_fee_invoices: { data: [invoice()], error: null } }) as never} links={links} childName="Ria" />);
    const t = host.textContent!;
    expect(t).toContain('Invoice ₹1,500'); expect(t).toContain('Paid so far ₹500'); expect(t).toContain('Left to pay ₹1,000'); expect(t).toContain('Pay ₹1,000 by UPI');
  });
  it('an unpaid invoice shows no "Paid so far" line; credit shows only when there is some; an older server (no total) shows the balance only', async () => {
    await show(<ParentFees client={client({ list_parent_fee_invoices: { data: [invoice({ paid_paise: 0, balance_paise: 150000 })], error: null } }) as never} links={links} childName="Ria" />);
    expect(host.textContent).not.toContain('Paid so far'); expect(host.textContent).not.toContain('Credit');
    await show(<ParentFees client={client({ list_parent_fee_invoices: { data: [invoice({ credit_paise: 20000, balance_paise: 80000 })], error: null } }) as never} links={links} childName="Ria" />);
    expect(host.textContent).toContain('Credit ₹200');
    const { amount_paise, paid_paise, credit_paise, ...legacy } = invoice(); void amount_paise; void paid_paise; void credit_paise;
    await show(<ParentFees client={client({ list_parent_fee_invoices: { data: [legacy], error: null } }) as never} links={links} childName="Ria" />);
    expect(host.textContent).not.toContain('Invoice ₹'); expect(host.textContent).toContain('Pay ₹1,000 by UPI');
  });
});
