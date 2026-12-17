// @vitest-environment happy-dom
// L13 mount 6a (L12 PR #473; 5.07, 5.08, 5.09, 15.09): the glance and insight cards' screen (prototype 'overview') shows
// L2's weekday bars and batch comparison and, below them, L12's CoachingOverview (milestones from real events, class
// numbers, time-saved estimate). Its data comes from deps.loadOverview; a failed load says so, never empty numbers.
// Behind the shared personalisedSpace flag. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { getPack } from '../../src/curriculum';
import { SpaceFlagProvider, StudioHost, type StudioData, type StudioDeps } from '../../src/space/mount';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const text = () => host.textContent ?? '';
const data = (): StudioData => ({ coachId: 'coach-ananya', pack: getPack('drawing'), batches: ananya.batches, sessions: ananya.sessions, history: [], now: NOW, timezone: TZ });
const taught = Array.from({ length: 10 }, (_, i) => ({ id: `t${i}`, batch_id: 'a1', starts_at: `2026-11-${String(i + 2).padStart(2, '0')}T10:30:00Z`, ends_at: `2026-11-${String(i + 2).padStart(2, '0')}T11:30:00Z`, room: '', status: 'completed' as const, attendance_revision: 0 }));
const extras = () => ({ history: taught, attendance: [{ date: '2026-11-02', present: 4, marked: 5 }], enrolments: [{ starts_on: '2026-10-01', ends_on: null }], fees: [{ due_on: '2026-11-05', paid: true }], parentConnections: [{ connected_at: '2026-11-10T05:00:00Z' }] });
const deps = (over: Partial<StudioDeps> = {}): StudioDeps => ({ load: vi.fn(async () => data()), savePlan: vi.fn(async () => ({ ok: true })), markIdea: vi.fn(async () => ({ ok: true })), approveRoadmap: vi.fn(async () => ({ ok: true })), loadOverview: vi.fn(async () => extras()), ...over });
const flag = (on: boolean) => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: on ? { space: true } : {} }, error: null }); return b; },
  rpc: async () => ({ data: null, error: null }),
});
const mount = async (d: StudioDeps, on = true, role: 'owner' | 'admin' | 'coach' = 'owner') => { await act(async () => { root.render(<SpaceFlagProvider client={flag(on)} userId="coach-ananya-fictional"><StudioHost route={{ kind: 'insights' }} deps={d} role={role} onBack={() => {}} /></SpaceFlagProvider>); }); await tick(); };
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('Coaching overview in the insights screen', () => {
  it('shows the weekday bars, then milestones from real taught classes, class numbers and the time estimate', async () => {
    await mount(deps());
    const t = text();
    expect(t).toContain('Batch comparison');
    expect(t).toContain('Milestones');
    expect(t).toContain('First class taught');
    expect(t).toContain('10 classes taught');
    expect(t).toContain('First parent connected');
    expect(t).toContain('Your classes in numbers');
    expect(t.indexOf('Batch comparison')).toBeLessThan(t.indexOf('Milestones'));
    // One screen, one title (QA W2.9 e2e strict heading check): only L2's "Your coaching at a glance" heading.
    expect([...host.querySelectorAll('[role=heading],h1,h2')].filter(h => h.textContent === 'Your coaching at a glance')).toHaveLength(1);
  });
  it('a failed overview load says so and shows no milestones or numbers (the weekday bars stay)', async () => {
    await mount(deps({ loadOverview: vi.fn(async () => { throw new Error('offline'); }) }));
    expect(text()).toContain('Batch comparison');
    expect(text()).toContain('Could not load your milestones and class numbers.');
    expect(text()).not.toContain('Milestones');
  });
  it('QA P145 MEDIUM (D-V4P-L1-10): a staff coach sees the glance bars only; academy-wide data is never read', async () => {
    const d = deps();
    await mount(d, true, 'coach');
    expect(text()).toContain('Batch comparison');
    expect(text()).not.toContain('Milestones');
    expect(text()).not.toContain('Could not load your milestones');
    expect(d.loadOverview).not.toHaveBeenCalled();
  });
  it('an admin sees the overview', async () => {
    await mount(deps(), true, 'admin');
    expect(text()).toContain('Milestones');
  });
  it('flag off: nothing loads or renders', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    const d = deps();
    await mount(d, false);
    expect(host.innerHTML).toBe('');
    expect(d.loadOverview).not.toHaveBeenCalled();
  });
});
