// @vitest-environment happy-dom
// P204: the drop-out watch pages students, enrolments and batches; a source that ignores the range must not make it loop forever.
// The card hides itself on any failure (AP-08), so the observable proof is the read count: it stops at the bound (a missing bound
// would reach the fake's 1,000-call cut-off).
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
const state = vi.hoisted(() => { (globalThis as any).__DEV__ = false; return { rangeCalls: 0 }; });
vi.mock('../../src/auth/client', () => {
  const builder = (table: string): unknown => new Proxy({}, { get: (_t, key) => {
    if (key === 'then') return (res: (v: unknown) => void) => res({ data: table === 'class_sessions' ? [{ id: 's1', batch_id: 'b1', starts_at: '2026-12-10T10:00:00Z', status: 'scheduled' }] : [], error: null });
    if (key === 'range') return (a: number, b: number) => {
      const full = table === 'students' && state.rangeCalls < 1000; if (table === 'students') state.rangeCalls++;
      const out = { data: Array.from({ length: full ? b - a + 1 : 0 }, () => ({ id: 'r1', name: 'Fictional' })), error: null };
      const after: unknown = new Proxy({}, { get: (_x, k) => (k === 'then' ? (res: (v: unknown) => void) => res(out) : () => after) });
      return after;
    };
    return () => builder(table);
  } });
  return { supabase: { from: (t: string) => builder(t), rpc: () => Promise.resolve({ data: [], error: null }) } };
});
import { MAX_PAGES } from '../../src/shared/paging';
import { CoachAttendanceAlerts } from '../../src/today/CoachAttendanceAlerts';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
describe('CoachAttendanceAlerts paging is bounded', () => {
  it('stops reading students at the page bound when the source never ends', async () => {
    const host = document.createElement('div'); document.body.appendChild(host);
    const root = createRoot(host);
    await act(async () => { root.render(<CoachAttendanceAlerts academyId="a" timezone="Asia/Kolkata" />); });
    for (let i = 0; i < 300; i++) await act(async () => { await Promise.resolve(); });
    expect(state.rangeCalls).toBeGreaterThan(0);
    expect(state.rangeCalls).toBeLessThanOrEqual(MAX_PAGES + 1);
    expect(host.textContent).toBe(''); // fails closed: the card hides itself
    await act(async () => { root.unmount(); });
  });
});
