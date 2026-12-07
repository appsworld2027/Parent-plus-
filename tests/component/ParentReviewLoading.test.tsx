// @vitest-environment happy-dom
// QA-PC-005 (part) PROVISIONAL: while "Review and share to Parent" loads the review, a spinner and a plain line show it is working;
// both go when the review appears or the load fails. The one-Save merge is held: e2e/acceptance/coach-needs-you.spec.ts is locked to the two labels.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-req' }));
vi.mock('../../src/auth/client', () => {
  const chain: any = { select: () => chain, eq: () => chain, order: () => chain, limit: async () => ({ data: [], error: null }) };
  return { supabase: { rpc: async () => ({ data: [], error: null }), from: () => chain } };
});
const gate = vi.hoisted(() => ({ release: (() => {}) as () => void, fail: false }));
vi.mock('../../src/observations/service', () => ({ getObservation: async () => {
  await new Promise<void>(r => { gate.release = r; });
  if (gate.fail) throw new Error('down');
  return { observation: { status: 'recorded', revision: 2, session_id: null, note: 'Fictional note' }, recipients: ['s1'], versions: [] };
} }));
vi.mock('../../src/class-media/service', () => ({ loadClassMedia: async () => ({ media: [], consents: [] }), mediaSetupError: () => 'The review could not load. Try again.' }));
vi.mock('../../src/roster/service', () => ({ loadRoster: async () => ({ students: [{ id: 's1', name: 'Fictional Ria' }] }) }));
vi.mock('../../src/observations/OpenParentFeedback', () => ({ OpenParentFeedback: () => null }));
import { ParentModuleReview } from '../../src/observations/ParentModuleReview';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 15; i++) await act(async () => { await Promise.resolve(); }); };
const open = async () => {
  await act(async () => { root.render(<ParentModuleReview academy="a1" observation="o1" revision={2} disabled={false} onWorking={() => {}} />); }); await tick();
  const b = [...host.querySelectorAll('[role="button"]')].find(n => n.textContent === 'Review and share to Parent') as HTMLElement;
  await act(async () => { b.click(); }); await tick();
};
const spinner = () => host.querySelector('[role="progressbar"]');
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); gate.fail = false; });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('QA-PC-005: review loading state', () => {
  it('shows a spinner and "Loading the review…" until the review appears', async () => {
    await open();
    expect(spinner()).not.toBeNull(); expect(host.textContent).toContain('Loading the review…');
    await act(async () => { gate.release(); }); await tick();
    expect(spinner()).toBeNull(); expect(host.textContent).not.toContain('Loading the review…');
    expect(host.textContent).toContain('Who should receive this?');
  });
  it('a failed load removes the spinner and says what happened', async () => {
    gate.fail = true; await open();
    expect(spinner()).not.toBeNull();
    await act(async () => { gate.release(); }); await tick();
    expect(spinner()).toBeNull(); expect(host.textContent).toContain('The review could not load. Try again.');
  });
});
