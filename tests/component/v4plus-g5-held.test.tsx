// @vitest-environment happy-dom
// G+5 C-3: the plan studio shows a clear "waiting for a qualified coach" state when a physical pack is held for sign-off
// (real families on, no recorded sign-off), and offers no plan. Default (real families off): unchanged. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPack } from '../../src/curriculum';
import { PlanStudio } from '../../src/space/ui';
import { NEEDS_NATIVE_REVIEW, STRING_KEYS, tr } from '../../src/identity';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const gym = getPack('gymnastics'), drawing = getPack('drawing');
const batches = [{ id: 'a1', name: 'Little Movers', when: 'Monday, 14 Dec · 4:00 PM' }];
let root: Root, host: HTMLElement;
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('strings', () => {
  it('both keys exist in English and Hindi and are on the native-review list', () => {
    for (const k of ['pack.awaitingSignOff.title', 'pack.awaitingSignOff.body'] as const) {
      expect(STRING_KEYS as readonly string[]).toContain(k);
      expect(tr(k, 'en')).not.toBe(k);
      expect(tr(k, 'hi')).toMatch(/[ऀ-ॿ]/);
      expect(NEEDS_NATIVE_REVIEW).toContain(k);
    }
    expect(tr('pack.awaitingSignOff.body', 'en', { subject: 'gymnastics' })).toContain('gymnastics');
  });
});
describe('plan studio held state', () => {
  it('default: no held card, plan offered', async () => {
    await render(<PlanStudio pack={gym} batches={batches} minutes={60} onUse={vi.fn()} />);
    expect(host.textContent).not.toContain('qualified coach');
  });
  it('real families on, no sign-off: clear state, no plan, Use disabled', async () => {
    const onUse = vi.fn();
    await render(<PlanStudio pack={gym} batches={batches} minutes={60} onUse={onUse} release={{ realFamilies: true }} />);
    expect(host.textContent).toContain('Waiting for a qualified coach');
    expect(host.querySelector('[aria-label="Stage 1 (editable)"]')).toBeNull();
    const use = host.querySelector('[role=button][aria-label="Use this plan"], [role=button][aria-label="Waiting for coach review"]') as HTMLElement | null;
    await act(async () => { use?.click(); });
    expect(onUse).not.toHaveBeenCalled();
  });
  it('Hindi', async () => {
    await render(<PlanStudio pack={gym} batches={batches} minutes={60} onUse={vi.fn()} release={{ realFamilies: true }} language="hi" />);
    expect(host.textContent).toContain(tr('pack.awaitingSignOff.title', 'hi'));
  });
  it('recorded sign-off opens it; a non-held pack is unaffected', async () => {
    await render(<PlanStudio pack={gym} batches={batches} minutes={60} onUse={vi.fn()} release={{ realFamilies: true, signoffs: { gymnastics: { name: 'Test Coach', date: '2026-12-20' } } }} />);
    expect(host.textContent).not.toContain('qualified coach');
    await render(<PlanStudio pack={drawing} batches={batches} minutes={60} onUse={vi.fn()} release={{ realFamilies: true }} />);
    expect(host.textContent).not.toContain('qualified coach');
  });
});
