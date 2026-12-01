// @vitest-environment happy-dom
// Track E browserless component tests: list indicator, failure notice, structured safety card.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SafetyBadge, SafetyFlagsNotice, useSafetyFlags } from '../../src/safety/SafetyIndicator';
import { SafetyCardForm } from '../../src/safety/SafetyCardForm';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const html = () => host.textContent ?? '';
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
async function render(node: React.ReactElement) { await act(async () => { root.render(node); }); await tick(); }
function List({ load, ids }: { load: () => Promise<Set<string> | null>; ids: string[] }) {
  const f = useSafetyFlags('acad', load);
  return <div><SafetyFlagsNotice state={f} />{ids.map(i => <p key={i}>{i}<SafetyBadge state={f} studentId={i} /></p>)}</div>;
}
describe('safety indicator on lists', () => {
  it('SI-C1 flags only children with a note; no note text is rendered', async () => {
    await render(<List ids={['a', 'b']} load={async () => new Set(['a'])} />);
    expect(host.querySelectorAll('[aria-label="Has a safety note"]')).toHaveLength(1);
    expect(host.querySelector('p')!.textContent).toContain('Safety note'); expect(html()).not.toMatch(/allergy|inhaler/i);
  });
  it('SI-C2 nobody flagged shows no badge and no warning', async () => {
    await render(<List ids={['a']} load={async () => new Set()} />);
    expect(host.querySelector('[aria-label="Has a safety note"]')).toBeNull(); expect(host.querySelector('[role="alert"]')).toBeNull();
  });
  it('SI-C3 a failed load shows one alert and no badges (never reads as no notes)', async () => {
    await render(<List ids={['a', 'b']} load={() => Promise.reject(new Error('down'))} />);
    expect(host.querySelectorAll('[role="alert"]')).toHaveLength(1); expect(html()).toMatch(/could not load/i); expect(host.querySelector('[aria-label="Has a safety note"]')).toBeNull();
  });
  it('SI-C4 while loading nothing is shown', async () => {
    await render(<List ids={['a']} load={() => new Promise(() => undefined)} />);
    expect(host.querySelector('[role="alert"]')).toBeNull(); expect(host.querySelector('[aria-label="Has a safety note"]')).toBeNull();
  });
  it('SI-C5 large list: 500 children render with one flagged', async () => {
    const ids = Array.from({ length: 500 }, (_, i) => `s${i}`);
    await render(<List ids={ids} load={async () => new Set(['s499'])} />); expect(host.querySelectorAll('[aria-label="Has a safety note"]')).toHaveLength(1);
  });
});
describe('structured safety card form', () => {
  const field = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLInputElement;
  const type = async (l: string, v: string) => { const e = field(l); const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(e), 'value')!.set!; await act(async () => { set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); }); };
  const press = async (l: string) => { await act(async () => { (host.querySelector(`[aria-label="${l}"]`) as HTMLElement).click(); }); await tick(); };
  it('SI-C6 refuses without the parent agreement and keeps the text; saves when ticked', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    await render(<SafetyCardForm studentId="s" save={save} load={async () => null} />);
    await type('Emergency contact', 'Asha 98450 00000'); await press('Save safety card');
    expect(save).not.toHaveBeenCalled(); expect(html()).toMatch(/agreement/i); expect(field('Emergency contact').value).toBe('Asha 98450 00000');
    await press('Parent agreed to this being recorded'); await press('Save safety card');
    expect(save).toHaveBeenCalledWith('s', { contact: 'Asha 98450 00000', pickup: '', consent: true }); expect(html()).toMatch(/saved/i);
  });
  it('SI-C7 a failed save says so and keeps what was typed', async () => {
    const save = vi.fn().mockRejectedValue({ code: '42501' });
    await render(<SafetyCardForm studentId="s" save={save} load={async () => null} />);
    await type('Emergency contact', 'Asha'); await press('Parent agreed to this being recorded'); await press('Save safety card');
    expect(host.querySelector('[role="alert"]')).not.toBeNull(); expect(field('Emergency contact').value).toBe('Asha');
  });
  it('SI-C9 an existing card is loaded and shown as saved; saving needs no new tick when nothing changed the agreement', async () => {
    const save = vi.fn().mockResolvedValue(undefined); const load = vi.fn().mockResolvedValue({ contact: 'Asha', pickup: 'Gran' });
    await render(<SafetyCardForm studentId="s" save={save} load={load} />);
    expect(html()).toMatch(/card saved/i); expect(field('Emergency contact').value).toBe('Asha');
    await type('Emergency contact', 'Asha B'); await press('Save safety card');
    expect(save).toHaveBeenCalledWith('s', { contact: 'Asha B', pickup: 'Gran', consent: true });
  });
  it('SI-C10 a failed card load warns and does not claim there is no card', async () => {
    await render(<SafetyCardForm studentId="s" save={vi.fn()} load={() => Promise.reject(new Error('x'))} />);
    expect(host.querySelector('[role="alert"]')).not.toBeNull(); expect(html()).not.toMatch(/no safety card/i);
  });
  it('SI-C11 Save is disabled when the existing card could not load (no overwrite of an unseen card)', async () => {
    const save = vi.fn().mockResolvedValue(undefined);
    await render(<SafetyCardForm studentId="s" save={save} load={() => Promise.reject(new Error('x'))} />);
    const b = host.querySelector('[aria-label="Save safety card"]') as HTMLElement;
    await act(async () => { b.click(); }); await tick(); expect(save).not.toHaveBeenCalled(); expect(b.getAttribute('aria-disabled')).toBe('true');
  });
  it('SI-C8 read-only (archived) child hides the save button', async () => {
    await render(<SafetyCardForm studentId="s" readOnly save={vi.fn()} load={async () => null} />); expect(host.querySelector('[aria-label="Save safety card"]')).toBeNull();
  });
});
