// @vitest-environment happy-dom
// QA-DEF-509 / QA-DEF-2209 (Batch B, P108): every Coach wrap-up link is at least 24 px tall (WCAG 2.5.8), so the
// links stay tappable and never collapse at 200% zoom. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const rows: Record<string, unknown[]> = {};
vi.mock('../../src/auth/client', () => {
  const query = (table: string) => { const q: Record<string, unknown> = {}; for (const m of ['select', 'eq', 'gte', 'lt']) q[m] = () => q;
    q.limit = async () => ({ data: rows[table] ?? [], error: null }); return q; };
  return { supabase: { from: query } };
});
import { CoachWrapUp } from '../../src/today/CoachWrapUp';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('CoachWrapUp link height', () => {
  it('both wrap-up links render and each has a minimum height of 24 px', async () => {
    rows.class_sessions = [{ id: 's1', starts_at: new Date(Date.now() - 1000).toISOString(), status: 'scheduled', attendance_revision: 0 }];
    rows.observations = [{ id: 'o1' }, { id: 'o2' }];
    await act(async () => { root.render(<CoachWrapUp academyId="a1" timezone="UTC" onSchedule={() => {}} onFeedback={() => {}} />); }); await tick();
    const links = Array.from(host.querySelectorAll<HTMLElement>('[role=button]'));
    // Not vacuous: both links exist with their real text.
    expect(links.map(l => l.getAttribute('aria-label'))).toEqual(['1 class needs attendance', '2 feedback drafts to finish']);
    for (const l of links) expect(parseFloat(getComputedStyle(l).minHeight)).toBeGreaterThanOrEqual(24);
  });
});
