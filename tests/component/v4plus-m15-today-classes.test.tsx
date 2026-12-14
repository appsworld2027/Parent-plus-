// @vitest-environment happy-dom
// BUILD-PLAN W2.10 (lane L7) M15 audit, 15.02 Attendance-ready sessions: the Today card lists today's active classes, each with a
// one-tap way into its attendance, and a failed load is an error, never a fabricated zero. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
const loadClasses = vi.fn();
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/classes/service', () => ({ loadClasses: (...a: unknown[]) => loadClasses(...a), classFailure: (_e: unknown, fallback: string) => fallback }));
import { TodayClasses } from '../../src/classes/TodayClasses';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;

const academy = { id: 'a1', name: 'Fictional Art Studio', timezone: 'Asia/Kolkata' } as any;
const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
const at = (hhmm: string) => new Date(`${today}T${hhmm}:00+05:30`).toISOString();
const sessions = [
  { id: 's1', batch_id: 'b1', starts_at: at('16:00'), ends_at: at('17:00'), room: 'Studio 1', status: 'scheduled', attendance_revision: 0 },
  { id: 's2', batch_id: 'b2', starts_at: at('17:30'), ends_at: at('18:30'), room: '', status: 'scheduled', attendance_revision: 1 },
  { id: 's3', batch_id: 'b1', starts_at: at('19:00'), ends_at: at('20:00'), room: 'Studio 1', status: 'cancelled', attendance_revision: 0 },
];
const context = { sessions, students: [], enrolments: [], batches: [
  { id: 'b1', name: 'Fictional Clay Club', room: 'Studio 1', monthly_fee_paise: 0, archived_at: null },
  { id: 'b2', name: 'Fictional Sketch Club', room: 'Studio 2', monthly_fee_paise: 0, archived_at: null }] };

let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
async function mount(onOpenSession = vi.fn(), onOpen = vi.fn()) {
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<FeedbackProvider><TodayClasses academy={academy} onOpen={onOpen} onOpenSession={onOpenSession} /></FeedbackProvider>); }); await tick();
  return { onOpenSession, onOpen };
}
afterEach(() => { act(() => root.unmount()); host.remove(); loadClasses.mockReset(); });
const label = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;

describe('15.02 Attendance-ready sessions on Today', () => {
  it('lists each active class in time order with Start class / Open attendance; the cancelled class is counted, not listed', async () => {
    loadClasses.mockResolvedValue(context);
    await mount();
    const text = host.textContent ?? '';
    expect(text).toContain('Fictional Clay Club'); expect(text).toContain('Fictional Sketch Club');
    expect(text.indexOf('16:00')).toBeLessThan(text.indexOf('17:30'));
    expect(text).not.toContain('19:00');
    expect(text).toContain('Studio 1 · Attendance to record'); expect(text).toContain('Location not set · Attendance saved');
    expect(text).toMatch(/1 class(es)? ha(s|ve) an attendance save\./); // plural copy is a logged follow-up (D-V4P-L7-01), not locked here
    expect(label('Open attendance for Fictional Clay Club at 16:00')?.textContent).toBe('Start class');
    expect(label('Open attendance for Fictional Sketch Club at 17:30')?.textContent).toBe('Open attendance');
  });
  it('one tap opens that class’s attendance on the Schedule screen', async () => {
    loadClasses.mockResolvedValue(context);
    const { onOpenSession, onOpen } = await mount();
    await act(async () => { label('Open attendance for Fictional Clay Club at 16:00')!.click(); });
    expect(onOpenSession).toHaveBeenCalledWith('s1');
    await act(async () => { (Array.from(host.querySelectorAll('[role="button"]')).find(b => b.textContent === 'Open classes and attendance') as HTMLElement).click(); });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
  it('touch targets for the per-class button are at least 44 px tall', async () => {
    loadClasses.mockResolvedValue(context);
    await mount();
    expect(getComputedStyle(label('Open attendance for Fictional Clay Club at 16:00')!).minHeight).toBe('44px');
  });
  it('a failed load shows the retry message, never zero classes', async () => {
    loadClasses.mockRejectedValue(new Error('offline'));
    await mount();
    const text = host.textContent ?? '';
    expect(text).toContain('Today’s classes could not be loaded. Open Schedule to retry.');
    expect(text).not.toContain('Classes today');
  });
});
