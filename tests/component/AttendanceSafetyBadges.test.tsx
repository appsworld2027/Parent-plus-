// @vitest-environment happy-dom
// Track P: Safety note badge on the assistant attendance roster; never the note text; failure never reads as "no notes".
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { AssistantAttendance } from '../../src/staff/AssistantAttendance';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const click = async (l: string) => { expect(el(l), l).toBeTruthy(); await act(async () => { el(l)!.click(); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const access = { academy_id: 'a1', academy_name: 'Fictional Studio', expires_at: '2027-01-15T00:00:00Z', batches: [{ id: 'b1', name: 'Art Basics' }] };
const cls = { id: 's1', batch_id: 'b1', batch_name: 'Art Basics', starts_at: '2026-11-30T10:00:00Z', ends_at: '2026-11-30T11:00:00Z', room: '', status: 'scheduled', attendance_revision: 0 };
const roster = (saved = false) => ({ id: 's1', status: 'scheduled', revision: saved ? 1 : 0, context: 'ctx', students: [{ id: 'st1', name: 'Tara', mark: saved ? 'present' : null }, { id: 'st2', name: 'Ravi', mark: saved ? 'late' : null }] });
async function open(flags: { data: unknown; error: unknown }, saved = false, calls: string[] = []) {
  const rpc = async (n: string, a: any) => { calls.push(`${n}:${JSON.stringify(a)}`); if (n === 'assistant_classes') return { data: [cls], error: null }; if (n === 'assistant_class_roster') return { data: roster(saved), error: null }; if (n === 'student_safety_flags') return flags; return { data: null, error: null }; };
  await act(async () => { root.render(<AssistantAttendance access={access} client={{ rpc } as any} now={() => new Date('2026-11-30T09:00:00Z')} />); }); await tick();
  await click(host.querySelector('[aria-label^="Open Art Basics"]')!.getAttribute('aria-label')!);
}
const badges = () => host.querySelectorAll('[aria-label="Has a safety note"]');
describe('assistant attendance safety badges', () => {
  it('shows the badge only on the flagged child, no note text', async () => {
    const calls: string[] = [];
    await open({ data: ['st1'], error: null }, false, calls);
    expect(badges()).toHaveLength(1);
    const rowOf = (n: string) => el(`${n} present`)!.parentElement!.parentElement!;
    expect(rowOf('Tara').textContent).toContain('Safety note'); expect(rowOf('Ravi').textContent).not.toContain('Safety note');
    expect(host.textContent).not.toMatch(/allerg|inhaler/i);
    expect(calls).toContain('student_safety_flags:{"target_academy":"a1"}');
  });
  it('also shows on the already-saved read-only roster', async () => {
    await open({ data: ['st2'], error: null }, true);
    expect(host.textContent).toContain('Attendance is already saved');
    expect(badges()).toHaveLength(1);
  });
  it('nobody flagged: no badge and no alert', async () => {
    await open({ data: [], error: null });
    expect(badges()).toHaveLength(0); expect(host.textContent).not.toContain('Safety flags could not load');
  });
  it('a failed flag load shows the alert and no badges', async () => {
    await open({ data: null, error: { message: 'x' } });
    expect(badges()).toHaveLength(0); expect(host.querySelector('[role="alert"]')!.textContent).toContain('Safety flags could not load');
  });
});
