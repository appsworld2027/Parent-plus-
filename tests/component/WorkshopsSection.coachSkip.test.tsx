// @vitest-environment happy-dom
// P120 item 4 (#415 review leftover): a Coach-role staff member never loads workshops (rows carry fee_paise), because the card
// returns null for a Coach anyway. Owner and Admin still load and see the card.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({ role: 'owner' as string, load: vi.fn() }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ academy: { id: 'a1', role: h.role } }) }));
vi.mock('../../src/auth/client', () => ({ supabase: { rpc: vi.fn() } }));
vi.mock('../../src/workshops/service', async orig => ({ ...(await orig<object>()), loadWorkshops: (...a: unknown[]) => h.load(...a) }));
import { WorkshopsSection } from '../../src/workshops/WorkshopsSection';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const mount = async () => { await act(async () => { root.render(<WorkshopsSection academy="a1" students={[]} />); }); await tick(); };
beforeEach(() => { h.load.mockReset(); h.load.mockResolvedValue([]); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('WorkshopsSection and the staff role', () => {
  it('WSS-01 a Coach: no workshop load at all (no fee rows fetched), nothing rendered', async () => {
    h.role = 'coach'; await mount();
    expect(h.load).not.toHaveBeenCalled();
    expect(host.textContent).toBe('');
  });
  it.each(['owner', 'admin'])('WSS-02 the %s loads workshops and sees the card', async role => {
    h.role = role; await mount();
    expect(h.load).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain('Workshops and camps');
  });
});
