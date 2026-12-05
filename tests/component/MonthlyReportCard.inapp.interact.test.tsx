// @vitest-environment happy-dom
// W0-T1: a prepared monthly report is shown for in-app delivery only; no WhatsApp control, even when a guardian phone is on file.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../src/auth/client', async () => {
  const { fakeSupabase } = await import('../support/fakeSupabase');
  const now = new Date().toISOString();
  return { supabase: fakeSupabase(c => c.table === 'class_sessions' ? { data: [{ id: 's1', starts_at: now, status: 'held' }] } : c.table === 'attendance' ? { data: [{ session_id: 's1', status: 'present' }] } : { data: [] }).client };
});
import { MonthlyReportCard } from '../../src/reports/MonthlyReportCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('MonthlyReportCard in-app only', () => {
  it('MR-W0 report text is shown with a phone on file, but nothing offers WhatsApp', async () => {
    await act(async () => { root.render(<MonthlyReportCard academy="a" academyName="Fictional Academy" timezone="Asia/Kolkata" student="s" name="Fictional Ria" phone="+919800000001" disabled={false} />); });
    await act(async () => { (host.querySelector('[aria-label^="Prepare"]') as HTMLElement).click(); }); await tick();
    expect(host.textContent).toContain('progress for Fictional Ria');
    expect(host.textContent).toContain('stays inside the app');
    expect(host.querySelector('[aria-label*="WhatsApp"]')).toBeNull(); expect(host.innerHTML).not.toContain('wa.me');
  });
});
