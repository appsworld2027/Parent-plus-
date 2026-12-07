// @vitest-environment happy-dom
// P116 F6: the trial card reads waitlisted_at, so it can order the waitlist the way the database does.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { TrialRequestsCard } from '../../src/trials/TrialRequestsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

describe('trial card waitlist order (F6)', () => {
  it('selects waitlisted_at for trial requests', async () => {
    const selects: string[] = [];
    const mk = (t: string) => { const c: any = { select: (s: string) => { if (t === 'trial_requests') selects.push(s); return c; }, eq: () => c, in: () => c, order: () => c, limit: () => c, then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) }; return c; };
    const client = { from: mk, rpc: async () => ({ data: null, error: null }) } as any;
    const host = document.createElement('div'); document.body.appendChild(host); const root = createRoot(host);
    await act(async () => { root.render(<TrialRequestsCard academy="a" academyName="Fictional Studio" batch="b" batchName="Fictional Clay" client={client} />); });
    for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); });
    expect(selects.length).toBeGreaterThan(0);
    for (const s of selects) expect(s.split(',')).toContain('waitlisted_at');
    await act(async () => { root.unmount(); });
  });
});
