// @vitest-environment happy-dom
// Browserless interaction test for G6 (RP-01, 04, 05): definitions, switching, 40-row preview, share, failure and recovery.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { ReportsCard } from '../../src/reports/ReportsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const text = () => host.textContent ?? '';
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const mk = (n: number) => ({ rows: [['Child', 'Batch'] as (string | number)[], ...Array.from({ length: n }, (_, i) => [`Kid${i}`, 'Clay'] as (string | number)[])], tally: n ? { Enrolments: n } : {} });
const mount = async (p: any) => { await act(async () => { root.render(<ReportsCard academy="a" timezone="Asia/Kolkata" today="2026-11-30" {...p} />); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('ReportsCard', () => {
  it('RP-01 shows the definition and counts, and switches report', async () => {
    const load = vi.fn(async (k: string) => k === 'Enrolment' ? mk(2) : mk(1)); await mount({ load });
    expect(text()).toContain('never as absent'); expect(text()).toContain('1 records'); await click('Show Enrolment report'); expect(load).toHaveBeenLastCalledWith('Enrolment'); expect(text()).toContain('2 records'); expect(text()).toContain('Archived children and ended enrolments are left out.');
  });
  it('RP-01 empty report says No data and offers no file', async () => { await mount({ load: async () => mk(0) }); expect(text()).toContain('No data'); expect(text()).toContain('0 records'); expect(el('Share Attendance file')).toBeNull(); });
  it('RP-04 preview shows 40 rows, the file has all rows', async () => {
    const deliver = vi.fn(async () => true); await mount({ load: async () => mk(60), deliver });
    expect(text()).toContain('Kid39'); expect(text()).not.toContain('Kid40'); expect(text()).toContain('Showing the first 40');
    await click('Share Attendance file'); expect(deliver).toHaveBeenCalledTimes(1); const [name, csv] = deliver.mock.calls[0] as unknown as [string, string]; expect(name).toBe('coach-plus-attendance-2026-11-30.csv'); expect(csv.charCodeAt(0)).toBe(0xFEFF); expect(csv.split('\r\n').length).toBe(62); expect(text()).toContain('File ready.');
  });
  it('RP-05 a refused share says nothing was changed; a failed load recovers with Try again', async () => {
    await mount({ load: async () => mk(1), deliver: async () => false }); await click('Share Attendance file'); expect(text()).toContain('Sharing is not available here. Nothing was changed.');
    await act(async () => { root.unmount(); }); root = createRoot(host); let n = 0;
    await mount({ load: async () => { if (!n++) throw new Error('x'); return mk(1); } }); expect(text()).toContain('could not be loaded'); await click('Try again'); expect(text()).toContain('1 records');
  });
  it('RP-05 a slow earlier report cannot overwrite the one chosen later', async () => {
    let release!: () => void; const gate = new Promise<void>(r => { release = r; });
    await mount({ load: async (k: string) => { if (k === 'Attendance') { await gate; return mk(5); } return mk(2); } }); await click('Show Enrolment report'); release(); await tick(); expect(text()).toContain('2 records'); expect(text()).not.toContain('5 records');
  });
});
