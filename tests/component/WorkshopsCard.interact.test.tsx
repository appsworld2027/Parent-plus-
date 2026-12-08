// @vitest-environment happy-dom
// V7 S-42 screen: create a workshop, enrol a child with an optional kit (separate lines), cancel with in-app notices and no automatic refund.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => { throw new Error('no provider'); } })); // P119: no auth provider here = the owner view (ownerSetup)
import { WorkshopsCard } from '../../src/workshops/WorkshopsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement; let rpc: ReturnType<typeof vi.fn>;
const W = { id: 'w1', title: 'Art camp', starts_on: '2026-12-20', ends_on: '2026-12-22', capacity: 2, fee_paise: 150000, kit_fee_paise: 20000, status: 'open' as 'open' | 'cancelled', enrolled: 0 };
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const q = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const click = async (l: string) => { await act(async () => { q(l)!.click(); }); await tick(); };
const type = async (l: string, v: string) => { const i = q(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(i, v); i.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const mount = async (workshops: any[] = [W]) => { await act(async () => { root.render(<WorkshopsCard academy="a" students={[{ id: 's1', name: 'Fictional Ria' }]} workshops={workshops} db={{ rpc } as never} onChanged={() => {}} disabled={false} />); }); };
beforeEach(() => { rpc = vi.fn(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('WorkshopsCard', () => {
  it('WSC-01 lists the workshop with fee and kit shown separately', async () => { await mount(); expect(host.textContent).toContain('Art camp'); expect(host.textContent).toContain('Fee ₹1,500'); expect(host.textContent).toContain('Kit ₹200'); });
  it('WSC-02 enrolling with the kit shows two invoice lines and the total', async () => {
    rpc.mockResolvedValue({ data: { invoice_id: 'i', total_paise: 170000, lines: [{ kind: 'fee', amount_paise: 150000 }, { kind: 'kit', amount_paise: 20000 }] }, error: null }); await mount();
    await click('Include kit for Fictional Ria in Art camp'); await click('Enrol Fictional Ria in Art camp');
    expect(rpc).toHaveBeenCalledWith('enrol_in_workshop', expect.objectContaining({ target_workshop: 'w1', target_student: 's1', with_kit: true }));
    expect(host.textContent).toContain('Fee ₹1,500'); expect(host.textContent).toContain('Kit ₹200'); expect(host.textContent).toContain('Total ₹1,700');
  });
  it('WSC-03 a full workshop shows the reason and keeps the screen', async () => {
    rpc.mockResolvedValue({ data: null, error: { message: 'This workshop is full' } }); await mount(); await click('Enrol Fictional Ria in Art camp');
    expect(host.textContent).toContain('This workshop is full'); expect(host.textContent).toContain('Art camp');
  });
  it('WSC-04 cancel needs a reason, tells families in the app only, and says refunds are reviewed by the coach', async () => {
    rpc.mockResolvedValue({ data: { notified: 1, channels: ['in_app'], refunds: 0 }, error: null }); await mount();
    await click('Cancel Art camp'); await click('Confirm cancel Art camp'); expect(rpc).not.toHaveBeenCalled(); expect(host.textContent).toContain('short reason');
    await type('Reason for cancelling Art camp', 'Tutor unwell'); await click('Confirm cancel Art camp');
    expect(rpc).toHaveBeenCalledWith('cancel_workshop', { target_academy: 'a', target_workshop: 'w1', cancel_reason: 'Tutor unwell' });
    expect(host.textContent).toContain('1 family told in the app'); expect(host.textContent).toContain('No refund is sent automatically'); expect(host.querySelector('[aria-label*="WhatsApp"]')).toBeNull();
  });
  it('WSC-05 creating with a bad end date is refused before any call', async () => {
    await mount([]); await type('Workshop title', 'Clay'); await type('Starts on (YYYY-MM-DD)', '2026-12-20'); await type('Ends on (YYYY-MM-DD)', '2026-12-19'); await type('Capacity', '5'); await click('Create workshop');
    expect(rpc).not.toHaveBeenCalled(); expect(host.textContent).toContain('end on or after');
  });
  it('WSC-06 cancelled workshops cannot be enrolled in', async () => { await mount([{ ...W, status: 'cancelled' }]); expect(q('Enrol Fictional Ria in Art camp')).toBeNull(); expect(host.textContent).toContain('Cancelled'); });
});
