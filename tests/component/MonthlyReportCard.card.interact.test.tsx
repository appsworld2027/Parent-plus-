// @vitest-environment happy-dom
// V7 / S-27: the coach's send is the approval. If the month's records change after the preview nothing is sent and the card is re-previewed;
// a note that reads as a promise is refused at send. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
const send = vi.hoisted(() => vi.fn(async (..._a: any[]) => ['h1']));
const state = vi.hoisted(() => ({ marks: [{ session_id: 's1', status: 'present' }] as { session_id: string; status: string }[], notes: [] as { id: string; note: string; recorded_at: string; audience: string }[] }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../src/reports/sendReport', async () => ({ ...(await vi.importActual<object>('../../src/reports/sendReport')), sendMonthlyReportInApp: send }));
vi.mock('../../src/auth/client', async () => {
  const { fakeSupabase } = await import('../support/fakeSupabase');
  const now = new Date().toISOString();
  return { supabase: fakeSupabase(c => c.table === 'class_sessions' ? { data: [{ id: 's1', starts_at: now, status: 'held' }, { id: 's2', starts_at: now, status: 'held' }] }
    : c.table === 'attendance' ? { data: state.marks } : c.table === 'observations' ? { data: state.notes } : c.table === 'observation_recipients' ? { data: state.notes.map(n => ({ observation_id: n.id, student_id: 's' })) } : { data: [] }).client };
});
import { MonthlyReportCard } from '../../src/reports/MonthlyReportCard';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const sendButton = () => host.querySelector('[aria-label="Send report in app"]') as HTMLElement | null;
const prepare = async () => { await act(async () => { (host.querySelector('[aria-label^="Prepare"]') as HTMLElement).click(); }); await tick(); };
beforeEach(async () => {
  send.mockClear(); state.marks = [{ session_id: 's1', status: 'present' }]; state.notes = [];
  document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<MonthlyReportCard academy="a" academyName="Fictional Academy" timezone="Asia/Kolkata" student="s" name="Fictional Ria" disabled={false} />); });
});
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('MonthlyReportCard approval (S-27)', () => {
  it('MC-01 records unchanged since the preview: send goes through', async () => {
    await prepare(); await act(async () => { sendButton()!.click(); }); await tick(); expect(send).toHaveBeenCalledTimes(1);
  });
  it('MC-02 an attendance edit after the preview withdraws the approval: nothing is sent, the card is re-previewed with the new numbers', async () => {
    await prepare(); expect(host.textContent).toContain('attended 1 of 1');
    state.marks = [{ session_id: 's1', status: 'present' }, { session_id: 's2', status: 'absent' }];
    await act(async () => { sendButton()!.click(); }); await tick();
    expect(send).not.toHaveBeenCalled(); expect(host.textContent).toMatch(/records changed/i); expect(host.textContent).toContain('attended 1 of 2'); expect(sendButton()).not.toBeNull();
    await act(async () => { sendButton()!.click(); }); await tick(); expect(send).toHaveBeenCalledTimes(1);
  });
  it('MC-03 a note that reads as a promise is refused at send with the exact wording, and nothing is sent', async () => {
    state.notes = [{ id: 'o1', note: 'She will master pinch pots by age 6.', recorded_at: new Date().toISOString(), audience: 'student' }];
    await prepare(); await act(async () => { sendButton()!.click(); }); await tick();
    expect(send).not.toHaveBeenCalled(); expect(host.textContent).toContain('reads as a promise');
  });
});
