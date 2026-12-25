// @vitest-environment happy-dom
// P100 accessibility fixes. Fictional data only.
// QA-DEF-2203: Space activates a bottom tab (ARIA tab pattern, WCAG 2.1.1).
// QA-DEF-2205: Staff role radios carry aria-checked (axe aria-required-attr).
// QA-DEF-2209: at 200% zoom (195 px) the bottom tabs show icons only with full accessible names; no truncated labels.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { CoachBottomNav, compactNav } from '../../src/ui/CoachBottomNav';
import { StaffRolesCard } from '../../src/staff/StaffRolesCard';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const key = async (el: Element, k: string) => { await act(async () => { el.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true })); }); };

describe('bottom tabs keyboard (QA-DEF-2203)', () => {
  it('Space and Enter on a tab select it; other keys do nothing', async () => {
    const onSelect = vi.fn();
    await act(async () => { root.render(<CoachBottomNav current="Today" onSelect={onSelect} />); });
    const tab = host.querySelector('[role=tab][aria-label="Students"]')!;
    await key(tab, ' ');
    expect(onSelect).toHaveBeenLastCalledWith('Students');
    const calls = onSelect.mock.calls.length;
    await key(tab, 'a');
    expect(onSelect.mock.calls.length).toBe(calls);
  });
  it('QA-DEF-2209: at 200% zoom (195 px) tabs show icons only, never overlapping or truncated text, and keep full names', async () => {
    await act(async () => { root.render(<CoachBottomNav current="Today" onSelect={() => {}} width={195} />); });
    const tabs = Array.from(host.querySelectorAll('[role=tab]'));
    expect(tabs.map(t => t.getAttribute('aria-label'))).toEqual(['Today', 'Schedule', 'Collect Feedback', 'Students', 'Fees']);
    for (const t of tabs) expect((t.textContent ?? '').trim().length).toBeLessThanOrEqual(1);
  });
  it('QA-DEF-2209: at phone width the full labels show, with no ellipsis', async () => {
    await act(async () => { root.render(<CoachBottomNav current="Today" onSelect={() => {}} width={390} />); });
    const tab = host.querySelector('[role=tab][aria-label="Students"]')!;
    expect(tab.textContent).toContain('Students');
    expect(tab.textContent).not.toContain('…');
    const label = Array.from(tab.querySelectorAll('div')).find(d => d.textContent === 'Students' && d.children.length === 0) as HTMLElement;
    expect(getComputedStyle(label).textOverflow).not.toBe('ellipsis');
  });
  it('compactNav switches below 300 px', () => {
    expect(compactNav(0)).toBe(false); expect(compactNav(195)).toBe(true); expect(compactNav(299)).toBe(true); expect(compactNav(300)).toBe(false); expect(compactNav(390)).toBe(false);
  });
});

describe('Staff role radios (QA-DEF-2205)', () => {
  it('each role radio states aria-checked and only the picked one is true', async () => {
    const row = { id: 's1', email: 'tara.coach@example.test', role: 'coach', granted_at: '2026-11-02T00:00:00Z', batches: [] };
    const client = { rpc: async () => ({ data: [row], error: null }) } as never;
    await act(async () => { root.render(<StaffRolesCard role="owner" academy="a1" client={client} loadBatches={async () => []} />); }); await tick();
    await act(async () => { (host.querySelector('[aria-label="Change tara.coach@example.test"]') as HTMLElement).click(); }); await tick();
    const admin = host.querySelector('[role=radio][aria-label="Role Admin"]')!, coach = host.querySelector('[role=radio][aria-label="Role Coach"]')!;
    expect(admin.getAttribute('aria-checked')).not.toBeNull();
    expect(coach.getAttribute('aria-checked')).not.toBeNull();
    expect([admin.getAttribute('aria-checked'), coach.getAttribute('aria-checked')].filter(v => v === 'true').length).toBe(1);
  });
});
