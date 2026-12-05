// @vitest-environment happy-dom
// S-43 UI leg: the coach checks the scrubbed text before it is shared. Prototype v4 V.problem: title "Report a problem",
// hint "Technical details only. No student names, contacts or tokens.", button "Prepare report", read-only "Report preview",
// note "(Check it yourself: other personal details may remain.)". Fictional data. Owner of the open parts: P28.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { blocked } from '../../helpers';
vi.mock('../../../../src/auth/client', () => ({ supabase: null }));
import { SupportCasesCard } from '../../../../src/support/SupportCasesCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const quiet = () => { const mk = () => { const c: any = { select: () => c, eq: () => c, in: () => c, order: () => c, limit: () => c, then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) }; return c; }; return { from: () => mk(), rpc: async () => ({ data: null, error: null }) } as any; };
const delivered: [string, string][] = [];
const mount = async () => { delivered.length = 0; await act(async () => { root.render(<SupportCasesCard academy="a" client={quiet()} deliver={async (n: string, t: string) => { delivered.push([n, t]); return true; }} build="9.9.9+test" />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('S-43 report a problem: nothing leaves before the coach confirms', () => {
  it('S-43 T14 text with an e-mail address is refused with the exact message and nothing is delivered', async () => {
    await mount(); await type('Problem description', 'Login failed for aarav@x.com'); await click('Share problem report');
    expect(text()).toContain('Remove emails and phone numbers before sharing.');
    expect(delivered).toHaveLength(0);
  });
  it('S-43 T15 clean text is delivered once, as coach-plus-problem.txt with the build line, even on a double tap', async () => {
    await mount(); await type('Problem description', 'Save button did nothing on Fees');
    const b = el('Share problem report')!; await act(async () => { b.click(); b.click(); }); await tick();
    expect(delivered).toEqual([['coach-plus-problem.txt', 'Coach Plus problem report\nBuild: 9.9.9+test\n\nSave button did nothing on Fees']]);
  });
  it('S-43 T16 empty text shows "Describe what went wrong." and delivers nothing (X1)', async () => {
    await mount(); await click('Share problem report');
    expect(text()).toContain('Describe what went wrong.'); expect(delivered).toHaveLength(0);
  });
  blocked('P28', 'S-43 T17 "Prepare report" shows a read-only scrubbed preview ([email] in place of the address) and delivers nothing yet', async () => {
    await mount(); await type('Problem description', 'Login failed for aarav@x.com');
    expect(el('Prepare report'), 'no "Prepare report" button on the problem form').not.toBeNull();
    await click('Prepare report');
    const preview = el('Report preview') as HTMLTextAreaElement | null;
    expect(preview, 'no "Report preview" field after preparing').not.toBeNull();
    expect(preview!.value).toContain('[email]'); expect(preview!.value).not.toContain('aarav@x.com');
    expect(text()).toContain('(Check it yourself: other personal details may remain.)');
    expect(delivered).toHaveLength(0);
  }, 'V8');
  blocked('P28', 'S-43 T18 only the confirmed preview is delivered, and the delivered text holds no address', async () => {
    await mount(); await type('Problem description', 'Login failed for aarav@x.com');
    expect(el('Prepare report'), 'no "Prepare report" button on the problem form').not.toBeNull();
    await click('Prepare report'); await click('Share problem report');
    expect(delivered).toHaveLength(1);
    expect(delivered[0][1]).toContain('[email]'); expect(delivered[0][1]).not.toContain('aarav@x.com');
  }, 'V8');
});
