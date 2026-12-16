// @vitest-environment happy-dom
// Parent-engagement lane (14.03, 14.05): the approved-plan source in Post update. Scaffold copied from v4plus-feedback-mount.test.tsx.
// (Original header) W4 lane L11 (P139) mount: the Feedback studio (14.02, 14.03, 15.03, 14.04) and the Sample report preview (14.07) inside the
// V4 Post update screen (src/observations/ObservationsScreen.tsx), only when personalisedSpace is on. Flag off: the V4 screen
// is unchanged. A studio draft is saved with the existing saveObservation(…, 'draft') for one child. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as any).__DEV__ = false; });
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid-new' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/photos/PhotoControl', () => ({ PhotoControl: () => null }));
vi.mock('../../src/observations/ParentModuleReview', () => ({ ParentModuleReview: () => null }));
const saved = vi.hoisted(() => [] as unknown[]);
const ctl = vi.hoisted(() => ({ context: null as unknown, saveFail: 0, delivered: [] as string[], hold: null as null | { student: string; release?: () => void }, families: null as unknown }));
const lists = vi.hoisted(() => ({ n: 0 }));
vi.mock('../../src/observations/service', () => ({
  loadObservationContext: async () => ctl.context ?? ({
    batches: [{ id: 'b1', name: 'Little Strokes Drawing', archived_at: null }, { id: 'b2', name: 'Jolly Phonics', archived_at: null }, { id: 'b3', name: 'Old Clay', archived_at: '2026-01-01' }],
    students: [{ id: 's1', name: 'Ria Sharma', archived_at: null }, { id: 's2', name: 'Kabir Mehta', archived_at: null }, { id: 's3', name: 'Meera Iyer', archived_at: null }],
    enrolments: [{ batch_id: 'b1', student_id: 's1', starts_on: '2000-01-01', ends_on: null }, { batch_id: 'b1', student_id: 's2', starts_on: '2000-01-01', ends_on: null },
      { batch_id: 'b2', student_id: 's3', starts_on: '2000-01-01', ends_on: null }], sessions: [] }),
  listObservations: async () => { lists.n++; return { observations: [], more: false }; },
  getObservation: async () => ({}),
  saveObservation: async (academy: string, draft: { id: string }, status: string) => { if (ctl.saveFail > 0) { ctl.saveFail--; throw new Error('offline'); } saved.push({ academy, draft, status }); return { ...draft, status }; },
  observationFailure: (_: unknown, f: string) => f,
}));
const pl = vi.hoisted(() => ({ plans: {} as Record<string, unknown>, calls: [] as string[], fail: false, hold: null as null | { batch: string; release?: () => void } }));
vi.mock('../../src/observations/approvedPlan', () => ({
  loadApprovedPlanForBatch: async (_c: unknown, batch: string) => { pl.calls.push(batch); if (pl.hold?.batch === batch) await new Promise<void>(r => { pl.hold!.release = r; }); if (pl.fail) throw new Error('offline'); return (pl.plans[batch] as never) ?? null; },
}));
const fam = vi.hoisted(() => ({ fail: 0 }));
vi.mock('../../src/roster/familiesService', () => ({
  loadFamilies: async () => (ctl.families as never) ?? [{ student_id: 's1', student_name: 'Ria Sharma', status: 'connected', link_id: 'l1', request_id: null, held_count: 0, oldest_held_expires_at: null },
    { student_id: 's2', student_name: 'Kabir Mehta', status: 'invited', link_id: null, request_id: null, held_count: 0, oldest_held_expires_at: null }],
  loadDeliveredUpdates: async (_a: string, student: string) => { ctl.delivered.push(student);
    if (ctl.hold && ctl.hold.student === student) await new Promise<void>(r => { ctl.hold!.release = r; }); if (fam.fail > 0) { fam.fail--; throw new Error('offline'); }
    if (student === 's2') return [{ id: 'k1', kind: 'feedback', date: '12 Dec', text: 'Kabir private update.' }];
    return student === 's1' ? [{ id: 'u1', kind: 'feedback', date: '12 Dec', text: 'Drew a calm spiral.' }, { id: 'u2', kind: 'feedback', date: '11 Dec', text: 'Shared paints with Meera.' }] : []; },
  familiesFailure: () => 'Could not load what this family sees. Check your connection and try again.',
}));
import { getPack } from '../../src/curriculum';
import { addActivityToPlan, buildPlan } from '../../src/teaching';
import { ObservationsScreen } from '../../src/observations/ObservationsScreen';
import { NOT_CONNECTED, PREVIEW_LABEL } from '../../src/learning';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const q = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;
const press = async (label: string) => { const el = q(label); if (!el) throw new Error(`No control "${label}"`); await act(async () => { el.click(); }); await tick(); };
const typeInto = async (label: string, v: string) => { const el = q(label) as HTMLInputElement; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
async function mount() {
  await act(async () => { root.render(<FeedbackProvider><ObservationsScreen academy={{ id: 'a1', name: 'Fictional', timezone: 'Asia/Kolkata' } as any} owner="o1" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>); });
  await tick();
}
beforeEach(() => { pl.plans = {}; pl.calls = []; pl.fail = false; pl.hold = null; ctl.context = null; ctl.saveFail = 0; ctl.delivered = []; ctl.hold = null; ctl.families = null; fam.fail = 0; saved.length = 0; lists.n = 0; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; });


const drawing = getPack('drawing'), phon = getPack('phonetics'), gym = getPack('gymnastics');
const idea = drawing.activities.find(a => !a.equipment.length) ?? drawing.activities[0];
const drawingPlan = { ...addActivityToPlan(buildPlan({ pack: drawing, minutes: 45, ageBand: '6-8' }), idea, drawing), title: 'Fictional spirals', observe: ['spiral control', 'patience'] };
const ON = () => { process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on'; };

describe('14.03 approved plan in Post update', () => {
  it('with an approved plan for the class: its areas come first, the card says "From your approved plan", prompts name the plan', async () => {
    ON(); pl.plans.b1 = drawingPlan; await mount();
    expect(host.textContent).toContain('From your approved plan');
    expect(host.textContent).toContain('What did you notice about spiral control in "Fictional spirals"?');
    const chips = [...host.querySelectorAll('[aria-label^="Area: "]')].map(e => e.getAttribute('aria-label'));
    expect(chips.slice(0, 2)).toEqual(['Area: spiral control', 'Area: patience']);
  });
  it('no approved plan: pack areas, no "From your approved plan", and the lookup was for the chosen class only', async () => {
    ON(); await mount();
    expect(host.textContent).not.toContain('From your approved plan'); expect(q('Area: line control')).not.toBeNull(); expect(pl.calls).toEqual(['b1']);
  });
  it('a lookup failure is invisible to the coach: the pack areas show and nothing crashes', async () => {
    ON(); pl.fail = true; await mount();
    expect(host.textContent).not.toContain('From your approved plan'); expect(q('Area: line control')).not.toBeNull(); expect(host.textContent).toContain('Make progress visible.');
  });
  it('switching class loads that class\'s own plan; a slow plan for the first class never lands on the second', async () => {
    ON(); pl.plans.b1 = drawingPlan; pl.plans.b2 = { ...buildPlan({ pack: phon, minutes: 30, ageBand: '6-8' }), title: 'Fictional sounds', observe: ['blending'] };
    pl.hold = { batch: 'b1' }; await mount();
    await press('Class: Jolly Phonics');
    expect(host.textContent).toContain('What did you notice about blending in "Fictional sounds"?');
    await act(async () => { pl.hold!.release?.(); }); await tick();
    expect(host.textContent).toContain('What did you notice about blending in "Fictional sounds"?'); expect(host.textContent).not.toContain('Fictional spirals');
  });
  it('flag off: no lookup at all and the V4 screen is unchanged', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    pl.plans.b1 = drawingPlan; await mount(); expect(pl.calls).toEqual([]); expect(host.textContent).not.toContain('From your approved plan');
  });
});

describe('14.05 home practice in Post update', () => {
  it('with an approved plan holding a Try This idea: the optional card shows per child, saves an UNAPPROVED in-app draft for that child only', async () => {
    ON(); pl.plans.b1 = drawingPlan; await mount();
    expect(host.textContent).toContain('Home practice (optional)'); expect(host.textContent).toContain('Sent in the app only, after you approve it.');
    await press('Save home practice draft for Ria Sharma');
    expect(saved).toHaveLength(1);
    const s0 = saved[0] as { academy: string; status: string; draft: { batch: string; audience: string; recipients: string[]; note: string; status: string } };
    expect(s0.status).toBe('draft'); expect(s0.draft.recipients).toEqual(['s1']); expect(s0.draft.audience).toBe('student'); expect(s0.draft.batch).toBe('b1');
    expect(s0.draft.note).toMatch(/^Optional home practice: /); expect(s0.draft.note).not.toMatch(/Kabir|Meera/);
    expect(host.textContent).toContain('Saved as a draft for Ria Sharma.');
  });
  it('the card follows the chosen child (For Kabir): the saved draft is Kabir\'s, never Ria\'s', async () => {
    ON(); pl.plans.b1 = drawingPlan; await mount();
    await press('For Kabir Mehta'); await press('Save home practice draft for Kabir Mehta');
    expect((saved[0] as { draft: { recipients: string[] } }).draft.recipients).toEqual(['s2']);
  });
  it('a failed save says so and nothing is half-saved; retry works', async () => {
    ON(); pl.plans.b1 = drawingPlan; ctl.saveFail = 1; await mount();
    await press('Save home practice draft for Ria Sharma'); expect(host.textContent).toContain('Could not save the draft.'); expect(saved).toEqual([]);
    await press('Save home practice draft for Ria Sharma'); expect(saved).toHaveLength(1);
  });
  it('no approved plan: no home practice card (it needs the plan\'s Try This idea)', async () => {
    ON(); await mount(); expect(host.textContent).not.toContain('Home practice (optional)');
  });
  it('a movement (physical) class explains why there is no home practice and offers no save', async () => {
    ON(); ctl.context = { batches: [{ id: 'g1', name: 'Tumble tots gym', archived_at: null }], students: [{ id: 's1', name: 'Ria Sharma', archived_at: null }],
      enrolments: [{ batch_id: 'g1', student_id: 's1', starts_on: '2000-01-01', ends_on: null }], sessions: [] };
    pl.plans.g1 = { ...buildPlan({ pack: gym, minutes: 40, ageBand: '6-8' }), title: 'Fictional rolls', observe: ['balance'] }; await mount();
    expect(host.textContent).toContain('Home practice (optional)'); expect(q('Save home practice draft for Ria Sharma')).toBeNull();
  });
  it('privacy A8: nothing is sent to a family from this screen; the only write is a draft observation', async () => {
    ON(); pl.plans.b1 = drawingPlan; await mount(); await press('Save home practice draft for Ria Sharma');
    expect(host.querySelector('[aria-label*="Send"]')).toBeNull(); expect(host.querySelector('a[href*="wa.me"]')).toBeNull();
    expect((saved as { status: string }[]).every(x => x.status === 'draft')).toBe(true);
  });
});
