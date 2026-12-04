// @vitest-environment happy-dom
// W0-T1/T3: ObservationsScreen and CoachAttendanceAlerts render with no WhatsApp control; alerts say they stay in the app.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const day = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
vi.mock('../../src/auth/client', async () => {
  const { fakeSupabase } = await import('../support/fakeSupabase');
  const d = (n: number) => new Date(Date.now() - n * 86_400_000).toISOString();
  return { supabase: fakeSupabase(c => {
    if (c.table === 'class_sessions') return { data: [1, 2, 3].map(n => ({ id: `s${n}`, batch_id: 'b', starts_at: d(n), status: 'held' })) };
    if (c.table === 'attendance') return { data: [1, 2, 3].map(n => ({ session_id: `s${n}`, student_id: 'k', status: 'absent' })) };
    if (c.table === 'students') return { data: [{ id: 'k', name: 'Fictional Ria', age_years: 7, archived_at: null }] };
    if (c.table === 'enrolments') return { data: [{ id: 'e', student_id: 'k', batch_id: 'b', starts_on: '2020-01-01', ends_on: null }] };
    if (c.table === 'batches') return { data: [{ id: 'b', name: 'Fictional Clay' }] };
    if (c.table === 'student_contacts') return { data: [{ student_id: 'k', phone: '+919999900001' }] };
    return { data: [] };
  }).client };
});
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'u' }));
vi.mock('../../src/observations/service', () => ({
  loadObservationContext: async () => ({ batches: [], students: [], enrolments: [], sessions: [] }),
  listObservations: async () => ({ observations: [], next: null }),
  getObservation: async () => ({ observation: null, recipients: [], versions: [] }),
  saveObservation: async () => ({}), observationFailure: () => ({ message: 'x', reference: 'r' }),
}));
vi.mock('../../src/photos/PhotoControl', () => ({ PhotoControl: () => null }));
vi.mock('../../src/observations/ParentModuleReview', () => ({ ParentModuleReview: () => null }));
import { CoachAttendanceAlerts } from '../../src/today/CoachAttendanceAlerts';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { ObservationsScreen } from '../../src/observations/ObservationsScreen';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 20; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
void day;
describe('WhatsApp gate screens', () => {
  it('GATE-04 attendance alert with a phone on file has no WhatsApp control and says it stays in the app', async () => {
    await act(async () => { root.render(<CoachAttendanceAlerts academyId="a" timezone="Asia/Kolkata" />); }); await tick();
    expect(host.textContent).toContain('Attendance alerts'); expect(host.textContent).toContain('stays inside the app');
    expect(host.querySelector('[aria-label*="WhatsApp"]')).toBeNull(); expect(host.textContent).not.toMatch(/on WhatsApp/);
  });
  it('GATE-05 observations screen renders with no WhatsApp control and states feedback is never sent by WhatsApp', async () => {
    await act(async () => { root.render(<FeedbackProvider><ObservationsScreen academy={{ id: 'a', name: 'Fictional Academy', timezone: 'Asia/Kolkata' } as any} owner="o" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} onLaunchHandled={() => {}} /></FeedbackProvider>); }); await tick();
    expect(host.textContent).toContain('never sent by WhatsApp'); expect(host.querySelector('[aria-label*="WhatsApp"]')).toBeNull();
    expect(host.textContent).not.toContain('Review WhatsApp message');
  });
});
