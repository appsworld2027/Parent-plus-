// @vitest-environment happy-dom
// S-35 accessibility (C4, G4 review finding 4, P97): every field of "Add a make-up class" has a visible label, and the input's
// accessible name is that label (aria-labelledby -> the visible text), so getByLabel('Capacity') finds the prefilled "8" field.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { MakeupProposeCard } from '../../src/classes/MakeupProposeCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
// Browser-style getByLabel: an input whose aria-labelledby points at an element whose visible text is exactly `name`.
function getByLabel(name: string): HTMLInputElement {
  const hits = [...host.querySelectorAll('input[aria-labelledby]')].filter(i => (i.getAttribute('aria-labelledby') ?? '').split(/\s+/).map(id => host.querySelector(`[id="${id}"]`)?.textContent?.trim()).join(' ') === name);
  if (hits.length !== 1) throw new Error(`getByLabel('${name}'): ${hits.length} matches`);
  return hits[0] as HTMLInputElement;
}
const client = { from: () => { const c: any = { select: () => c, eq: () => c, in: () => c, order: () => c, limit: () => c, then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) }; return c; }, rpc: async () => ({ data: null, error: null }) } as any;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('S-35 Add a make-up class: labelled fields', () => {
  it('Capacity and Already booked are visible labels and the accessible names of the prefilled 8 and 0 fields', async () => {
    await act(async () => { root.render(<MakeupProposeCard academy="ac" batch="b" timezone="Asia/Kolkata" members={[]} client={client} />); }); await tick();
    expect(getByLabel('Capacity').value).toBe('8');
    expect(getByLabel('Already booked').value).toBe('0');
    expect(getByLabel('Date')).toBeTruthy(); expect(getByLabel('Time')).toBeTruthy();
    for (const l of ['Capacity', 'Already booked', 'Date', 'Time']) expect([...host.querySelectorAll('div')].some(d => d.children.length === 0 && d.textContent === l)).toBe(true);
  });
  it('two cards on one screen keep their label ids unique', async () => {
    await act(async () => { root.render(<><MakeupProposeCard academy="ac" batch="b" timezone="Asia/Kolkata" members={[]} client={client} /><MakeupProposeCard academy="ac" batch="c" timezone="Asia/Kolkata" members={[]} client={client} /></>); }); await tick();
    const ids = [...host.querySelectorAll('input[aria-labelledby]')].map(i => i.getAttribute('aria-labelledby'));
    expect(ids.length).toBe(8); expect(new Set(ids).size).toBe(8);
  });
});
