// @vitest-environment happy-dom
// CC-28: the roster read fails, so no report text is built for the coach to share.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../src/auth/client', async () => { const { fakeSupabase } = await import('../support/fakeSupabase'); return { supabase: fakeSupabase(c => c.table === 'students' ? { error: new Error('students down') } : { data: [] }).client }; });
import { MonthlyReportCard } from '../../src/reports/MonthlyReportCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('MonthlyReportCard fail-closed', () => {
  it('CC-28 a failed names query shows the retry message and no report text or share button', async () => {
    await act(async () => { root.render(<MonthlyReportCard academy="a" academyName="Fictional Academy" timezone="Asia/Kolkata" student="s" name="Fictional Ria" disabled={false} />); });
    const btn = host.querySelector('[aria-label^="Prepare"]') as HTMLElement; await act(async () => { btn.click(); }); await tick();
    expect(host.textContent).toContain('could not be prepared'); expect(host.textContent).not.toContain('progress for Fictional Ria'); expect(host.querySelector('[aria-label="Share report on WhatsApp"]')).toBeNull();
  });
});
