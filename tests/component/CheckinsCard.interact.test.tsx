// @vitest-environment happy-dom
// Browserless interaction test for G6 (CK-02..05): nothing sent until tapped, no phone, dismiss, corrupt storage, failure.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: () => null, setItem: async () => {} } }));
import { CheckinsCard } from '../../src/checkins/CheckinsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const row = (id: string, name: string, phone: string | null, last = 'c16') => ({ studentId: id, name, batchId: 'b', streak: 2, lastSessionId: last, batch: 'Clay', phone });
const memory = (initial: string | null = null, failSet = false) => { const m = { v: initial, sets: 0 }; return { m, store: { get: async () => m.v, set: async (_: string, v: string) => { if (failSet) throw new Error('x'); m.v = v; m.sets++; } } }; };
const mount = async (p: Partial<React.ComponentProps<typeof CheckinsCard>>) => { await act(async () => { root.render(<CheckinsCard academy="a" academyName="Fictional Arts" timezone="Asia/Kolkata" {...p as any} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('CheckinsCard', () => {
  it('CK-01 nothing to show renders nothing', async () => { await mount({ load: async () => [], store: memory().store }); expect(host.textContent).toBe(''); });
  it('CK-02/03 shows the fixed fact-only message; nothing opens until the coach taps', async () => {
    const open = vi.fn(); await mount({ load: async () => [row('a', 'Fictional Ria', '+919800000001')], store: memory().store, openLink: open });
    expect(text()).toContain('Worth a kind check-in'); expect(text()).toContain('No reply needed if you are busy.'); expect(text()).toContain('does not guess why'); expect(open).not.toHaveBeenCalled();
    await click('Open in WhatsApp for Fictional Ria'); expect(open).toHaveBeenCalledTimes(1); expect(String(open.mock.calls[0][0])).toContain('https://wa.me/919800000001?text=');
  });
  it('CK-03 no phone: says so and offers Share; a share failure is readable', async () => {
    const share = vi.fn(async () => { throw new Error('no'); }); await mount({ load: async () => [row('a', 'Fictional Ria', null)], store: memory().store, shareText: share });
    expect(text()).toContain('no WhatsApp number saved'); expect(el('Open in WhatsApp for Fictional Ria')).toBeNull();
    await click('Share message for Fictional Ria'); expect(share).toHaveBeenCalledTimes(1); expect(text()).toContain('Sharing is not available here.');
  });
  it('CK-04 dismiss hides on this device and persists; a newer absence returns; corrupt storage is ignored', async () => {
    const { m, store } = memory(); await mount({ load: async () => [row('a', 'Fictional Ria', null), row('b', 'Fictional Tara', null)], store });
    await click('Dismiss for Fictional Ria'); expect(text()).not.toContain('Fictional Ria · Clay'); expect(text()).toContain('Fictional Tara'); expect(m.sets).toBe(1);
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await mount({ load: async () => [row('a', 'Fictional Ria', null)], store: memory(m.v).store }); expect(host.textContent).toBe('');
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await mount({ load: async () => [row('a', 'Fictional Ria', null, 'c18')], store: memory(m.v).store }); expect(text()).toContain('Fictional Ria');
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await mount({ load: async () => [row('a', 'Fictional Ria', null)], store: memory('{{garbage').store }); expect(text()).toContain('Fictional Ria');
  });
  it('CK-04 a failed save still hides it now and says it may return', async () => {
    await mount({ load: async () => [row('a', 'Fictional Ria', null)], store: memory(null, true).store }); await click('Dismiss for Fictional Ria'); expect(text()).toContain('Hidden for now');
  });
  it('CK-05 load failure shows a calm message and Try again recovers', async () => {
    let n = 0; await mount({ load: async () => { if (!n++) throw new Error('x'); return [row('a', 'Fictional Ria', null)]; }, store: memory().store });
    expect(text()).toContain('could not be loaded'); await click('Try again'); expect(text()).toContain('Fictional Ria');
  });
});
