// @vitest-environment happy-dom
// S-43 review finding (P87): sharing without "Prepare report" must still scrub names the app knows (defence in depth),
// and must fail closed when those names cannot be read. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SupportCasesCard } from '../../src/support/SupportCasesCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
async function type(l: string, v: string) { const e = el(l) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); }
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const byTable = (failNames: boolean) => (t: string) => { const c: any = { select: () => c, eq: () => c, in: () => c, order: () => c, limit: () => c, then: (f: any) => Promise.resolve(failNames && t !== 'support_cases' ? { data: null, error: { message: 'x' } } : { data: t === 'students' ? [{ name: 'Ria Sen' }] : t === 'student_contacts' ? [{ name: 'Meera Sen' }] : [], error: null }).then(f) }; return c; };
const mount = async (failNames: boolean, deliver: any) => { await act(async () => { root.render(<SupportCasesCard academy="a" client={{ from: byTable(failNames), rpc: async () => ({ data: null, error: null }) } as any} deliver={deliver} build="9.9.9+test" />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('S-43 share without a prepared preview', () => {
  it('SC-12 known student and contact names are scrubbed before delivery even without Prepare report', async () => {
    const d = vi.fn(async (_n: string, _t: string) => true); await mount(false, d);
    await type('Problem description', 'Ria could not save; Meera Sen saw it'); await click('Share problem report');
    expect(d.mock.calls).toEqual([['coach-plus-problem.txt', 'Coach Plus problem report\nBuild: 9.9.9+test\n\n[name] could not save; [name] saw it']]);
  });
  it('SC-13 when names cannot be read, a direct share is refused (fail closed) and the coach is told to prepare the report', async () => {
    const d = vi.fn(async () => true); await mount(true, d);
    await type('Problem description', 'Ria could not save'); await click('Share problem report');
    expect(d).not.toHaveBeenCalled(); expect(text()).toContain('Student names could not be checked. Tap Prepare report and check it first.');
  });
  it('SC-14 (G8 P96) when names cannot be read, Prepare report refuses and shows no preview, so Share delivers nothing', async () => {
    const d = vi.fn(async () => true); await mount(true, d);
    await type('Problem description', 'Ria could not save'); await click('Prepare report');
    expect(el('Report preview')).toBeNull(); expect(text()).toContain('Student names could not be checked. Tap Prepare report and check it first.');
    await click('Share problem report');
    expect(d).not.toHaveBeenCalled();
  });
  it('SC-15 (G8 P96) a preview built from text that changed during the name lookup is discarded', async () => {
    let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    const slow = (t: string) => { const c: any = { select: () => c, eq: () => c, in: () => c, order: () => c, limit: () => c, then: (f: any) => (t === 'support_cases' ? Promise.resolve({ data: [], error: null }) : gate.then(() => ({ data: t === 'students' ? [{ name: 'Ria Sen' }] : [], error: null }))).then(f) }; return c; };
    const d = vi.fn(async () => true);
    await act(async () => { root.render(<SupportCasesCard academy="a" client={{ from: slow, rpc: async () => ({ data: null, error: null }) } as any} deliver={d} build="9.9.9+test" />); }); await tick();
    await type('Problem description', 'Save froze'); await click('Prepare report');
    await type('Problem description', 'Save froze for Ria'); release(); await tick();
    expect(el('Report preview')).toBeNull();
  });
  it('SC-16 (G8 P96) when the name lists hit their limit, the preview carries a warning to check names', async () => {
    const big = (t: string) => { const c: any = { select: () => c, eq: () => c, in: () => c, order: () => c, limit: () => c, then: (f: any) => Promise.resolve({ data: t === 'students' ? Array.from({ length: 2000 }, (_, i) => ({ name: `Kid${i}` })) : [], error: null }).then(f) }; return c; };
    await act(async () => { root.render(<SupportCasesCard academy="a" client={{ from: big, rpc: async () => ({ data: null, error: null }) } as any} deliver={vi.fn(async () => true)} build="9.9.9+test" />); }); await tick();
    await type('Problem description', 'Save froze'); await click('Prepare report');
    expect(el('Report preview')).not.toBeNull(); expect(text()).toContain('Not every student name could be checked. Remove any names yourself.');
  });
});
