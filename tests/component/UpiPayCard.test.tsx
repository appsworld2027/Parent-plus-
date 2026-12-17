// @vitest-environment happy-dom
// S-29 (screen `upi`, prototype v4): link text, "I have paid" claim, confirm once. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { UpiPayCard } from '../../src/fees/UpiPayCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const target = { invoice_id: 'i1', amount_paise: 120000, vpa: 'coach@examplebank', payee: 'Fictional Studio', note: 'Pottery 2026-11', open_claim: false };
const show = async (props: Partial<React.ComponentProps<typeof UpiPayCard>> = {}) => { await act(async () => { root.render(<UpiPayCard role="coach" target={target} claimId={null} onConfirm={async () => {}} onClaim={async () => {}} {...props} />); }); };
const button = (label: string) => [...host.querySelectorAll('[role="button"]')].find(b => b.textContent?.includes(label)) as HTMLElement | undefined;
describe('UpiPayCard', () => {
  it('S-29 parent: a friendly Pay button with the right amount, payee and UPI id; the raw upi:// link is never shown; no child name', async () => {
    await show({ role: 'parent' });
    expect(host.textContent).not.toContain('upi://'); expect(host.textContent).toContain('The app never moves money and never marks anything paid on its own.');
    expect(host.textContent).toContain('Fictional Studio'); expect(host.textContent).toContain('coach@examplebank'); expect(button('Pay ₹1,200 in your UPI app')).toBeTruthy();
    expect(host.textContent).not.toContain('Fictional Child');
  });
  it('QA-DEF-6440 coach never sees the parent Pay panel (no link, no Pay button), also when nothing is due', async () => {
    await show(); expect(host.textContent).toBe('');
    await show({ target: { ...target, amount_paise: 0 } }); expect(host.textContent).toBe('');
  });
  it('S-29 no VPA set up: coach is told to add it, no link is shown', async () => {
    await show({ target: { ...target, vpa: null, payee: null } });
    expect(host.textContent).not.toContain('upi://'); expect(host.textContent).toContain('Add your UPI id');
  });
  it('S-29 nothing due: no link, honest line', async () => { await show({ role: 'parent', target: { ...target, amount_paise: 0 } }); expect(host.textContent).toContain('Nothing is due.'); expect(host.textContent).not.toContain('upi://'); });
  it('S-29 parent taps "I have paid" once and the button locks while saving', async () => {
    let release!: () => void; const onClaim = vi.fn(() => new Promise<void>(r => { release = r; }));
    await show({ role: 'parent', onClaim });
    await act(async () => { button('I have paid')!.click(); button('I have paid')!.click(); });
    expect(onClaim).toHaveBeenCalledTimes(1); await act(async () => { release(); });
  });
  it('S-29 coach double tap on Confirm calls the service once and says one receipt only', async () => {
    let release!: () => void; const onConfirm = vi.fn(() => new Promise<void>(r => { release = r; }));
    await show({ claimId: 'c1', onConfirm });
    expect(host.textContent).toContain('Parent says paid');
    await act(async () => { button('Confirm receipt')!.click(); button('Confirm receipt')!.click(); });
    expect(onConfirm).toHaveBeenCalledTimes(1); await act(async () => { release(); });
    expect(host.textContent).toContain('Receipt recorded once.');
  });
  it('S-29 a failed confirm shows the error and allows a retry', async () => {
    const onConfirm = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce(undefined);
    await show({ claimId: 'c1', onConfirm });
    await act(async () => { button('Confirm receipt')!.click(); });
    expect(host.textContent).toContain('Not saved'); await act(async () => { button('Confirm receipt')!.click(); });
    expect(onConfirm).toHaveBeenCalledTimes(2);
  });
});
