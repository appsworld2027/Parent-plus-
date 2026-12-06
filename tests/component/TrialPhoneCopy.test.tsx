// @vitest-environment happy-dom
// QA-DEF-2409: the trial card distinguishes "no number" from "number without country code", and a 10-digit Indian number gets a WhatsApp reply. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { TrialRequestsCard } from '../../src/trials/TrialRequestsCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const row = (id: string, child: string, phone: string | null) => ({ id, batch_id: 'b', child_name: child, guardian_phone: phone, note: null, status: 'declined', decision_note: null, created_at: '2026-12-01T00:00:00Z', proposed_time: null, seat_offered_at: null, family_reply: null, enrolled_student_id: null, hold_expires_at: null });
const closed = [row('1', 'Fictional Mira', '9000000202'), row('2', 'Fictional Dev', '12345'), row('3', 'Fictional Ana', null)];
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('TrialRequestsCard phone copy (QA-DEF-2409)', () => {
  it('reply button for a 10-digit number, country-code hint for an unusable one, "No phone" only when none', async () => {
    const client: any = { rpc: async () => ({ data: null, error: null }), from: () => { let isClosed = false; const c: any = { select: () => c, eq: () => c, in: (_: string, v: string[]) => { isClosed = v.includes('declined'); return c; }, order: () => c, limit: () => c, then: (f: any) => Promise.resolve({ data: isClosed ? closed : [], error: null }).then(f) }; return c; } };
    await act(async () => { root.render(<TrialRequestsCard academy="a" academyName="Fictional Studio" batch="b" batchName="Fictional Clay" client={client} />); }); await tick();
    const t = host.textContent ?? '';
    expect(t).toContain('Reply to Fictional Mira on WhatsApp');
    expect(t).toContain('WhatsApp needs this number with its country code');
    expect((t.match(/No phone number saved/g) ?? []).length).toBe(1);
  });
});
