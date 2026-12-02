// @vitest-environment happy-dom
// Track P: roster safety flags refresh when a note is saved (they used to load once per mount).
import React, { act, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SafetyBadge, SafetyFlagsNotice, useSafetyFlags } from '../../src/safety/SafetyIndicator';
import { SafetyNote } from '../../src/safety/SafetyNote';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const badges = () => host.querySelectorAll('[aria-label="Has a safety note"]').length;
function Probe({ load, saveNote }: { load: (a: string) => Promise<Set<string> | null>; saveNote: () => Promise<void> }) {
  const [tickN, setTick] = useState(0);
  const flags = useSafetyFlags('acad', load, tickN);
  return <div><SafetyFlagsNotice state={flags} /><SafetyBadge state={flags} studentId="s1" />
    <SafetyNote studentId="s1" load={async () => ''} save={saveNote} onSaved={() => setTick(n => n + 1)} /></div>;
}
async function typeAndSave(text: string) {
  const e = host.querySelector('[aria-label="Safety and health note"]') as HTMLTextAreaElement;
  await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!.call(e, text); e.dispatchEvent(new Event('input', { bubbles: true })); }); await tick();
  const btn = [...host.querySelectorAll('[role="button"]')].find(b => /safety note/i.test(b.textContent ?? '')) as HTMLElement;
  expect(btn).toBeTruthy();
  await act(async () => { btn.click(); }); await tick();
}
describe('flags refresh after a note is saved', () => {
  it('SF-R1 a saved note makes the badge appear without remounting', async () => {
    let flagged = false; const load = vi.fn(async () => new Set(flagged ? ['s1'] : []));
    const save = vi.fn(async () => { flagged = true; });
    await act(async () => { root.render(<Probe load={load} saveNote={save} />); }); await tick();
    expect(badges()).toBe(0); expect(load).toHaveBeenCalledTimes(1);
    await typeAndSave('Peanut allergy'); expect(save).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledTimes(2); expect(badges()).toBe(1);
  });
  it('SF-R2 a failed save does not refresh and does not change the badge', async () => {
    const load = vi.fn(async () => new Set<string>());
    await act(async () => { root.render(<Probe load={load} saveNote={async () => { throw new Error('x'); }} />); }); await tick();
    await typeAndSave('Peanut allergy'); expect(load).toHaveBeenCalledTimes(1); expect(badges()).toBe(0);
  });
  it('SF-R3 a failed refresh shows the alert, never a stale badge or "no notes"', async () => {
    let n = 0; const load = vi.fn(async () => { if (++n > 1) throw new Error('down'); return new Set(['s1']); });
    await act(async () => { root.render(<Probe load={load} saveNote={async () => {}} />); }); await tick(); expect(badges()).toBe(1);
    await typeAndSave('Updated'); expect(badges()).toBe(0);
    expect(host.querySelector('[role="alert"]')!.textContent).toMatch(/could not load/i);
  });
  it('SF-R4 while reloading the current badges stay (no flicker to empty), then update', async () => {
    let n = 0; let release!: (s: Set<string>) => void;
    const load = vi.fn(() => ++n === 1 ? Promise.resolve(new Set(['s1'])) : new Promise<Set<string>>(r => { release = r; }));
    await act(async () => { root.render(<Probe load={load} saveNote={async () => {}} />); }); await tick();
    await typeAndSave('Updated'); expect(badges()).toBe(1);
    await act(async () => { release(new Set()); }); await tick(); expect(badges()).toBe(0);
  });
});
