// @vitest-environment happy-dom
// W0-T1/T3: no control sends child content to WhatsApp from these screens; in-app wording appears instead.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: () => null, setItem: async () => {} } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'u' }));
vi.mock('../../src/observations/service', () => ({ saveObservation: async () => ({}) }));
import { CheckinsCard } from '../../src/checkins/CheckinsCard';
import { MakeupCard } from '../../src/classes/MakeupCard';
import { ClassCloseKit } from '../../src/classshare/ClassCloseKit';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const noWa = () => { expect(text()).not.toMatch(/on WhatsApp|Open in WhatsApp|Share on WhatsApp/); expect(host.querySelector('[aria-label*="WhatsApp"]')).toBeNull(); expect(host.innerHTML).not.toContain('wa.me'); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const recent = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
describe('WhatsApp gate for child content', () => {
  it('GATE-01 check-in with a phone offers no WhatsApp control and says it stays in the app', async () => {
    await act(async () => { root.render(<CheckinsCard academy="a" academyName="Fictional Arts" timezone="Asia/Kolkata" store={{ get: async () => null, set: async () => {} }} load={async () => [{ studentId: 'a', name: 'Fictional Ria', batchId: 'b', streak: 2, lastSessionId: 'c', batch: 'Clay', phone: '+919800000001' } as any]} />); }); await tick();
    expect(text()).toContain('Fictional Ria'); noWa(); expect(text()).toContain('inside the app');
  });
  it('GATE-02 make-up offer with a phone offers no WhatsApp control', async () => {
    const data: any = { class_sessions: [{ id: 's1', starts_at: recent(3), status: 'cancelled' }], attendance: [], makeup_offers: [{ id: 'o1', student_id: 'a', original_session_id: 's1', reason: 'cancelled', proposed_time: 'Saturday 4 pm', status: 'offered' }] };
    const mk = (t: string) => { const c: any = { select: () => c, eq: () => c, in: () => c, gte: () => c, order: () => c, limit: () => c, then: (f: any) => Promise.resolve({ data: data[t] ?? [], error: null }).then(f) }; return c; };
    const client: any = { from: mk, rpc: async () => ({ data: null, error: null }) };
    await act(async () => { root.render(<MakeupCard academy="a" academyName="Fictional Studio" batch="b" batchName="Clay" timezone="Asia/Kolkata" members={[{ id: 'a', name: 'Fictional Ria', phone: '+910000000001' } as any]} client={client} />); }); await tick();
    expect(text()).toContain('Family said yes to make-up for Fictional Ria'); noWa();
  });
  it('GATE-03 class update preview offers no WhatsApp share', async () => {
    await act(async () => { root.render(<ClassCloseKit academy={{ id: 'a', name: 'Fictional Studio', timezone: 'Asia/Kolkata' }} session={{ id: 's', batch_id: 'b' }} className="Clay" date="2026-12-05" roster={[{ id: 'r', name: 'Fictional Ria' }]} marks={{ r: 'present' } as any} loadNotes={async () => new Map()} open={() => { throw new Error('opened'); }} />); }); await tick();
    const box = host.querySelector('[aria-label="Class update text"]') as HTMLTextAreaElement;
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(box, 'We made pots.'); box.dispatchEvent(new Event('input', { bubbles: true })); }); await tick();
    await act(async () => { (host.querySelector('[aria-label="Preview update"]') as HTMLElement).click(); }); await tick();
    expect(host.querySelector('[data-testid="update-preview"]')).not.toBeNull(); noWa();
  });
});
