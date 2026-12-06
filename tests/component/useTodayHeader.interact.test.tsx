// @vitest-environment happy-dom
// The Today header data (fees, next class) must never show one academy's figures under another.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { useTodayHeader } from '../../src/today/useTodayHeader';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const data = (name: string) => ({ invoices: [], next: { id: name, batchName: name, label: 'x' }, nextFailed: false });
function Probe({ academy, load, active = true }: { academy: string; load: any; active?: boolean }) {
  const h = useTodayHeader(academy, 'Asia/Kolkata', active, load);
  return <div id="out" data-failed={h ? String(h.nextFailed) : 'none'} data-fees={h ? (h.invoices === null ? 'null' : 'list') : 'none'}>{h ? h.next?.batchName : 'none'}</div>;
}
const out = () => host.querySelector('#out')!.textContent;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('useTodayHeader', () => {
  it('HDR-01 loads for the academy and shows its data', async () => {
    await act(async () => { root.render(<Probe academy="a" load={async () => data('Academy A class')} />); }); await tick();
    expect(out()).toBe('Academy A class');
  });
  it('HDR-02 clears the previous academy data at once when the academy changes, even if the new load never finishes', async () => {
    await act(async () => { root.render(<Probe academy="a" load={async () => data('Academy A class')} />); }); await tick();
    expect(out()).toBe('Academy A class');
    await act(async () => { root.render(<Probe academy="b" load={() => new Promise(() => {})} />); }); await tick();
    expect(out()).toBe('none');
  });
  it('HDR-03 a slow load for the old academy cannot overwrite the new academy', async () => {
    let finishA!: (v: any) => void;
    await act(async () => { root.render(<Probe academy="a" load={() => new Promise(r => { finishA = r; })} />); });
    await act(async () => { root.render(<Probe academy="b" load={async () => data('Academy B class')} />); }); await tick();
    await act(async () => { finishA(data('Academy A class')); }); await tick();
    expect(out()).toBe('Academy B class');
  });
  it('HDR-04 a failed load gives an explicit failed state, not empty data', async () => {
    await act(async () => { root.render(<Probe academy="a" load={async () => { throw new Error('x'); }} />); }); await tick();
    const el = host.querySelector('#out')!;
    expect(el.getAttribute('data-failed')).toBe('true');
    expect(el.getAttribute('data-fees')).toBe('null');
    expect(out()).toBe('');
  });
  // QA-DEF-3303 (P104): after "I cannot teach today" the header reloads (reload key), so a cancelled class is not shown as next.
  it('HDR-R reloads when the reload key changes', async () => {
    let calls = 0; const load = async () => { calls++; return data(calls === 1 ? 'Before cancel' : 'After cancel'); };
    function P({ k }: { k: number }) { const h = useTodayHeader('a', 'Asia/Kolkata', true, load, k); return <div id="out">{h ? h.next?.batchName : 'none'}</div>; }
    await act(async () => { root.render(<P k={0} />); }); await tick(); expect(out()).toBe('Before cancel');
    await act(async () => { root.render(<P k={1} />); }); await tick(); expect(out()).toBe('After cancel'); expect(calls).toBe(2);
  });
});
