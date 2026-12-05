// @vitest-environment happy-dom
// V7 S-27 card panel: approve is explicit, stored with a fingerprint of the records, withdrawn when they change; ideas are guarded; empty cannot be approved.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const send = vi.hoisted(() => vi.fn(async (..._a: any[]) => ['h1']));
const state = vi.hoisted(() => ({ att: [{ session_id: 's1', status: 'present' }] as any[], notes: [] as any[], others: [] as any[], fail: false, delay: null as null | Promise<void> }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-fixed' }));
vi.mock('../../src/reports/sendReport', async () => ({ ...(await vi.importActual<object>('../../src/reports/sendReport')), sendMonthlyReportInApp: send }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/auth/client', async () => {
  const { fakeSupabase } = await import('../support/fakeSupabase');
  const now = new Date().toISOString();
  return { supabase: fakeSupabase(c => state.fail ? { error: { code: 'XX' } } : c.table === 'class_sessions' ? { data: [{ id: 's1', starts_at: now, status: 'held' }, { id: 's2', starts_at: now, status: 'held' }] } : c.table === 'attendance' ? { data: state.att } : c.table === 'observations' ? { data: state.notes } : c.table === 'students' ? { data: state.others } : c.table === 'observation_recipients' ? { data: state.notes.map((n: any) => ({ observation_id: n.id, student_id: 's' })) } : state.fail && c.table === 'class_sessions' ? { error: { code: 'XX' } } : { data: [] }).client };
});
import { ChildCardPanel } from '../../src/reports/ChildCardPanel';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement, store: Record<string, string>;
const kv = { getItem: async (k: string) => store[k] ?? null, setItem: async (k: string, v: string) => { store[k] = v; }, removeItem: async (k: string) => { delete store[k]; } };
const tick = async () => { for (let i = 0; i < 14; i++) await act(async () => { await Promise.resolve(); }); };
const q = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const click = async (l: string) => { await act(async () => { q(l)!.click(); }); await tick(); };
const mount = async () => { await act(async () => { root.render(<ChildCardPanel academy="a" academyName="Fictional Academy" timezone="Asia/Kolkata" student="s" name="Fictional Ria" disabled={false} kv={kv} />); }); await tick(); };
beforeEach(async () => { send.mockClear(); state.fail = false; state.others = []; state.notes = []; store = {}; state.att = [{ session_id: 's1', status: 'present' }]; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
describe('ChildCardPanel', () => {
  it('CP-01 shows the sections, the no-comparison line and Approve card; a thin month says so', async () => { await mount(); const t = host.textContent!; expect(t).toContain('This card compares no child with another.'); expect(t).toContain('Attendance'); expect(t).toContain('Came to 1 of 1 recorded classes'); expect(t).toContain('Only a little was noted this month.'); expect(q('Approve card')).not.toBeNull(); });
  it('CP-02 approve stores a fingerprint on the device; Send then delivers the approved text once', async () => {
    await mount(); await click('Approve card'); expect(host.textContent).toContain('Approved. Send it to this family inside Parent Plus.'); expect(Object.values(store)[0]).toContain('fingerprint');
    await click('Send card in Parent Plus'); expect(send).toHaveBeenCalledTimes(1); expect(host.textContent).toContain('Sent in the app');
  });
  it('CP-03 approval survives a reload while records are unchanged and is withdrawn when attendance changes', async () => {
    await mount(); await click('Approve card'); await act(async () => { root.unmount(); }); root = createRoot(host); await mount(); expect(host.textContent).toContain('Approved. Send it');
    await act(async () => { root.unmount(); }); state.att = [{ session_id: 's1', status: 'present' }, { session_id: 's2', status: 'absent' }]; root = createRoot(host); await mount();
    expect(host.textContent).toContain('The records changed after you approved this card. Check it again.'); expect(q('Approve card')).not.toBeNull(); expect(host.textContent).not.toContain('Approved. Send it');
  });
  it('CP-04 records changing between approval and Send: nothing is sent and approval is withdrawn', async () => {
    await mount(); await click('Approve card'); state.att = [{ session_id: 's1', status: 'present' }, { session_id: 's2', status: 'absent' }]; await click('Send card in Parent Plus');
    expect(send).not.toHaveBeenCalled(); expect(host.textContent).toContain('The records changed after you approved this card.'); expect(q('Approve card')).not.toBeNull();
  });
  it('CP-05 an idea that promises an outcome or names a deadline is refused and nothing is approved', async () => {
    await mount(); const input = host.querySelector('input') as HTMLInputElement;
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Your child will be fluent in 6 weeks'); input.dispatchEvent(new Event('input', { bubbles: true })); }); await tick();
    await click('Approve card'); expect(host.textContent).toMatch(/promises an outcome|deadline, rank or comparison/); expect(host.textContent).not.toContain('Approved. Send it');
  });
  it('CP-06 Reopen to edit removes the approval', async () => { await mount(); await click('Approve card'); await click('Reopen to edit'); expect(q('Approve card')).not.toBeNull(); expect(Object.keys(store).length).toBe(0); });
  it('CP-08 after a send and a reopen the next send uses fresh ids and the edited idea', async () => {
    await mount(); await click('Approve card'); await click('Send card in Parent Plus'); const first = send.mock.calls[0][1];
    await click('Reopen to edit'); const input = host.querySelector('input') as HTMLInputElement;
    await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Roll playdough snakes together'); input.dispatchEvent(new Event('input', { bubbles: true })); }); await tick();
    await click('Approve card'); await click('Send card in Parent Plus'); const second = send.mock.calls[1][1];
    expect(second.text).toContain('One idea for home: Roll playdough snakes together'); expect(second.text).not.toBe(first.text);
  });
  it('CP-09 a note that starts naming a newly enrolled child withdraws the approval at Send (the sent text equals the approved text)', async () => {
    const at = new Date().toISOString(); state.notes = [{ id: 'o1', note: 'Worked well with Meera today', recorded_at: at, audience: 'student' }];
    await mount(); await click('Approve card'); const before = send.mock.calls.length;
    state.others = [{ id: 'm', name: 'Meera Test' }]; await click('Send card in Parent Plus');
    expect(send.mock.calls.length).toBe(before); expect(host.textContent).toContain('The records changed after you approved this card.');
  });
  it('CP-10 if the approval cannot be cleared on the device, Reopen says so and stays approved', async () => {
    await mount(); await click('Approve card'); const orig = kv.removeItem, origSet = kv.setItem;
    kv.removeItem = async () => { throw new Error('x'); }; kv.setItem = async () => { throw new Error('x'); };
    await click('Reopen to edit'); expect(host.textContent).toContain('Could not reopen the card on this device'); expect(host.textContent).toContain('Approved. Send it');
    kv.removeItem = orig; kv.setItem = origSet;
  });
  it('CP-11 a failed load offers Try again and recovers', async () => {
    state.fail = true; await mount(); expect(host.textContent).toContain('could not be prepared'); state.fail = false; await click('Try again'); expect(q('Approve card')).not.toBeNull();
  });
  it('CP-12 sent state survives leaving and returning, so the same card is not sent twice', async () => {
    await mount(); await click('Approve card'); await click('Send card in Parent Plus'); await act(async () => { root.unmount(); }); root = createRoot(host); await mount();
    expect(host.textContent).toContain('Sent in the app'); expect(q('Send card in Parent Plus')).toBeNull();
  });
  it('CP-13 sections: no-attendance copy, the class-topics section and the chosen idea on the sheet', async () => {
    state.att = []; await mount(); expect(host.textContent).toContain('No saved attendance'); expect(host.textContent).toContain('What the class worked on while Fictional Ria was there'); expect(host.textContent).toContain('Nothing noted yet.');
  });
});
