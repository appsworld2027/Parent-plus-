// @vitest-environment happy-dom
// QA-DEF-1910: "Add to My Week" with 2026-02-30 shows "Enter a real date." next to the Date field and sends nothing.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { MyWeekCard } from '../../src/today/MyWeekCard';
import { addOwnSlot, type OwnSlotWriter } from '../../src/classes/ownSlots';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); }
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('QA-DEF-1910 impossible date in Add your own slot', () => {
  it('shows the reason under the Date field and makes no request', async () => {
    const calls: unknown[] = [];
    const client = { from: (t: string) => ({ insert: (r: unknown) => { calls.push([t, r]); return { select: () => ({ single: async () => ({ data: null, error: { code: '22008' } }) }) }; } }) } as unknown as OwnSlotWriter;
    await act(async () => { root.render(<MyWeekCard source={{ load: async () => [] }} start="2026-02-25" addSlot={input => addOwnSlot(client, 'a1', input)} />); }); await tick();
    await type('Date', '2026-02-30'); await type('Start', '18:00'); await type('End', '19:00'); await type('Where or what', 'Fictional home visit');
    await act(async () => { el('Add to My Week')!.click(); }); await tick();
    expect(calls).toEqual([]);
    expect(host.querySelector('[data-testid="own-slot-date-error"]')?.textContent).toBe('Enter a real date.');
  });
});
