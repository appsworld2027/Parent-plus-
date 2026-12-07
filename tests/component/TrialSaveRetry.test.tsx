// @vitest-environment happy-dom
// QA-DEF-3601: if the answer to "Save trial request" is lost after the server saved, tapping Save again does not create a second row. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { TrialRequestsCard } from '../../src/trials/TrialRequestsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement;
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
function makeClient(loseFirstAnswer: boolean) {
  const stored: any[] = []; let logs = 0;
  const mk = (table: string) => { const f: Record<string, unknown> = {}; const c: any = { select: () => c, eq: (k: string, v: unknown) => { f[k] = v; return c; }, is: (k: string) => { f[k] = null; return c; }, gte: () => c, in: () => c, order: () => c, limit: () => c,
    then: (r: any) => Promise.resolve({ data: table !== 'trial_requests' ? [] : 'child_name' in f ? stored.filter(x => x.child_name === f.child_name && x.guardian_phone === f.guardian_phone) : [], error: null }).then(r) }; return c; };
  return { stored, logs: () => logs, client: { from: mk, rpc: async (n: string, a: any) => {
    if (n !== 'log_trial_request') return { data: null, error: null };
    logs++; stored.push({ id: `t${stored.length + 1}`, child_name: a.name_in, guardian_phone: a.phone_in || null });
    if (loseFirstAnswer && logs === 1) throw new TypeError('Failed to fetch'); return { data: `t${stored.length}`, error: null };
  } } as any };
}
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const fill = async (c: any) => {
  await act(async () => { root.render(<TrialRequestsCard academy="a" academyName="Fictional Studio" batch="b" batchName="Fictional Clay" client={c} />); }); await tick();
  await act(async () => { el('Add a trial request').click(); }); await tick(); await type('Trial child name', 'Rohan Test');
};
describe('TrialRequestsCard save retry (QA-DEF-3601)', () => {
  it('lost answer, then Save again: one row, and the coach is told it was saved', async () => {
    const m = makeClient(true); await fill(m.client);
    await act(async () => { el('Save trial request').click(); }); await tick();
    expect(host.textContent).toContain('Could not save the request');
    await act(async () => { el('Save trial request').click(); }); await tick();
    expect(m.stored).toHaveLength(1); expect(m.logs()).toBe(1); expect(host.textContent).toContain('Trial request saved.');
  });
  it('a normal save still calls the server once', async () => {
    const m = makeClient(false); await fill(m.client);
    await act(async () => { el('Save trial request').click(); }); await tick();
    expect(m.logs()).toBe(1); expect(host.textContent).toContain('Trial request saved.');
  });
});
