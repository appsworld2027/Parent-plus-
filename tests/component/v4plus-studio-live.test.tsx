// @vitest-environment happy-dom
// W2.6 wiring (lane L2, after #447): the studios read and write through lane L3's services with an injected client.
// Requirement IDs: 11.10 (Use this plan saves to that class), 11.11 (reuse to other batches, as drafts, safety re-checked),
// 12.06 (Save for later → "Your saved ideas", 25 a page), 12.08 (useful / tried / not relevant stored). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPack } from '../../src/curriculum';
import { packEquipment, studioIdea, studioPlan } from '../../src/space';
import { PlanStudioLive, SavedIdeasScreen, TryThisLive } from '../../src/space/ui';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const drawing = getPack('drawing');
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const btn = (label: string) => host.querySelector(`[role=button][aria-label="${label}"]`) as HTMLElement | null;
const click = async (label: string) => { const b = btn(label); expect(b, label).toBeTruthy(); await act(async () => { b!.click(); }); await tick(); };
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

type Res = { data: unknown; error: { message?: string } | null };
// A fake client: rpc answers per function name; from(table) answers every read chain with the table's rows.
function fakeClient(rpc: Record<string, (args: Record<string, unknown>) => Res>, tables: Record<string, Res | ((filters: unknown[][]) => Res)> = {}) {
  const calls: { name: string; args: Record<string, unknown> }[] = [];
  const reads: { table: string; filters: unknown[][] }[] = [];
  const client = {
    calls, reads,
    rpc: vi.fn(async (name: string, args: Record<string, unknown> = {}) => { calls.push({ name, args }); return (rpc[name] ?? (() => ({ data: null, error: { message: 'missing' } })))(args); }),
    from: (table: string) => {
      const filters: unknown[][] = [];
      reads.push({ table, filters });
      const answer = () => { const t = tables[table] ?? { data: [], error: null }; return Promise.resolve(typeof t === 'function' ? t(filters) : t); };
      const b: Record<string, unknown> = {};
      for (const m of ['select', 'eq', 'not', 'order']) b[m] = (...a: unknown[]) => { filters.push([m, ...a]); return b; };
      b.range = (...a: unknown[]) => { filters.push(['range', ...a]); return answer(); };
      b.maybeSingle = () => answer();
      return b;
    },
  };
  return client;
}
const batches = [
  { id: 'a1', name: 'Little Strokes', when: 'Monday, 14 Dec · 4:00 PM', sessionId: 's-a1' },
  { id: 'a2', name: 'Sketching Juniors', when: 'Monday, 14 Dec · 5:00 PM', sessionId: 's-a2' },
  { id: 'a3', name: 'No class yet' },
];

describe('11.10 Use this plan saves the plan to that class', () => {
  it('saves as approved with the batch and class session, then says so', async () => {
    const c = fakeClient({ save_session_plan: () => ({ data: 1, error: null }) });
    await render(<PlanStudioLive client={c} pack={drawing} batches={batches} minutes={60} />);
    await click('Use this plan');
    const call = c.calls.find(x => x.name === 'save_session_plan')!;
    expect(call.args).toMatchObject({ batch: 'a1', session: 's-a1', pack: 'drawing', plan_status: 'approved' });
    expect(btn('Saved to your next class ✓')).toBeTruthy();
  });
  it('a failed save keeps the plan on screen and shows the reason; nothing is marked saved', async () => {
    const c = fakeClient({ save_session_plan: () => ({ data: null, error: { message: 'boom' } }) });
    await render(<PlanStudioLive client={c} pack={drawing} batches={batches} minutes={60} />);
    await click('Use this plan');
    expect(host.querySelector('[role=alert]')!.textContent).toBe('Could not save the plan. Try again.');
    expect(btn('Use this plan')).toBeTruthy();
  });
  it('a batch with no upcoming class cannot be saved and says why', async () => {
    const c = fakeClient({ save_session_plan: () => ({ data: 1, error: null }) });
    await render(<PlanStudioLive client={c} pack={drawing} batches={batches} minutes={60} batchId="a3" />);
    await click('Use this plan');
    expect(c.calls.some(x => x.name === 'save_session_plan')).toBe(false);
    expect(host.querySelector('[role=alert]')!.textContent).toBe('Choose the class this plan is for.');
  });
  it('an approved plan already saved for the class shows as saved on open', async () => {
    const c = fakeClient({}, { session_plans: { data: { id: 'p1', status: 'approved', version: 2, plan: { templateId: 'x' }, source_plan_id: null }, error: null } });
    await render(<PlanStudioLive client={c} pack={drawing} batches={batches} minutes={60} />);
    expect(text()).toContain('A plan is already saved for this class (version 2).');
  });
});

describe('11.11 reuse for my other batches', () => {
  it('copies the saved plan as a draft to each other batch that has a class, and reports how many', async () => {
    const c = fakeClient({ save_session_plan: () => ({ data: 1, error: null }) },
      { session_plans: { data: { id: 'p1', status: 'approved', version: 1, plan: { ...studioPlan({ pack: drawing, minutes: 60 }).plan!, batchId: 'a1', sessionId: 's-a1' } /* a real drawing plan: the stored plan is re-checked (QA-482) */, source_plan_id: null }, error: null } });
    await render(<PlanStudioLive client={c} pack={drawing} batches={batches} minutes={60} />);
    await click('Use this plan');
    await click('Reuse for my other batches');
    const drafts = c.calls.filter(x => x.name === 'save_session_plan' && x.args.plan_status === 'draft');
    expect(drafts.map(d => d.args.session)).toEqual(['s-a2']);
    expect(drafts[0].args.source).toBe('p1');
    expect(text()).toContain('Saved as a draft for 1 other batch. Batches without an upcoming class were skipped.');
  });
});

describe('12.06 / 12.08 Try This marks are stored', () => {
  it('loads the stored history, and Save idea / Useful are written with the date', async () => {
    const c = fakeClient({ coach_saved_item_mark: () => ({ data: null, error: null }) });
    const idea = studioIdea({ pack: drawing, coachId: 'u1', date: '2026-12-14', history: [] })!;
    await render(<TryThisLive client={c} userId="u1" pack={drawing} coachId="u1" date="2026-12-14" onAddToNextClass={vi.fn()} />);
    await click('Save idea'); await click('Useful');
    expect(c.calls.map(x => [x.args.item, x.args.new_state, x.args.on_date])).toEqual([[idea.id, 'saved', '2026-12-14'], [idea.id, 'useful', '2026-12-14']]);
  });
  it('a stored "not relevant" idea is never offered again', async () => {
    const first = studioIdea({ pack: drawing, coachId: 'u1', date: '2026-12-14', history: [] })!;
    const c = fakeClient({}, { coach_saved_items: { data: [{ item_id: first.id, state: 'not_relevant', state_on: '2026-12-01', saved_on: null }], error: null } });
    await render(<TryThisLive client={c} userId="u1" pack={drawing} coachId="u1" date="2026-12-14" onAddToNextClass={vi.fn()} />);
    expect(host.querySelector('[role=heading][aria-level="2"]')!.textContent).not.toBe(first.title);
  });
  it('a failed history load says so and still offers an idea; a failed mark says so', async () => {
    const c = fakeClient({ coach_saved_item_mark: () => ({ data: null, error: { message: 'x' } }) }, { coach_saved_items: { data: null, error: { message: 'x' } } });
    await render(<TryThisLive client={c} userId="u1" pack={drawing} coachId="u1" date="2026-12-14" onAddToNextClass={vi.fn()} />);
    expect(text()).toContain('Could not load your ideas.');
    await click('Save idea');
    expect(text()).toContain('Could not save. Try again.');
  });
});

describe('12.06 Your saved ideas', () => {
  it('lists saved ideas newest first, 25 a page, with Show more when there is another page', async () => {
    const ids = drawing.activities.map(a => a.id);
    const rows = Array.from({ length: 26 }, (_, i) => ({ item_id: ids[i % ids.length], saved_on: '2026-12-14' }));
    const c = fakeClient({}, { coach_saved_items: { data: rows, error: null } });
    await render(<SavedIdeasScreen client={c} userId="u1" packs={[drawing]} />);
    expect(text()).toContain('Your saved ideas');
    expect(text()).toContain(drawing.activities[0].title);
    expect(btn('Show more ideas')).toBeTruthy();
  });
  it('empty: invites the coach to save ideas; an idea no longer in the pack is not shown', async () => {
    const c = fakeClient({}, { coach_saved_items: { data: [{ item_id: 'gone-idea', saved_on: '2026-12-14' }], error: null } });
    await render(<SavedIdeasScreen client={c} userId="u1" packs={[drawing]} />);
    expect(text()).toContain('Save ideas you love and find them here.');
    expect(text()).not.toContain('gone-idea');
  });
});

// 13.08 / 13.10 wiring: approving the roadmap stores a teaching path version on the device (curriculum version kept),
// shares it with parents in the app, and emits RoadmapApproved (ids only).
import { buildRoadmap } from '../../src/teaching';
import { createEventBus } from '../../src/experience';
import { RoadmapStudioLive } from '../../src/space/ui';
import { loadPath, type KV } from '../../src/teachingpath/store';
import { NOW, TZ, weekly } from '../v4plus/fixtures';
const memKV = (): KV => { const d = new Map<string, string>(); return { getItem: async k => d.get(k) ?? null, setItem: async (k, v) => { d.set(k, v); }, removeItem: async k => { d.delete(k); } }; };
const roadmap = buildRoadmap({ pack: drawing, batchId: 'a1', sessions: weekly('a1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ });

describe('13.08 / 13.10 roadmap approval is stored, shared and announced', () => {
  it('Approve my roadmap saves version 1 with the curriculum version, shares it, emits RoadmapApproved and shows the parent summary', async () => {
    const kv = memKV(), bus = createEventBus(), seen: unknown[] = [];
    bus.on('RoadmapApproved', e => seen.push(e));
    const c = fakeClient({ publish_teaching_path_versioned: () => ({ data: 1, error: null }) });
    await render(<RoadmapStudioLive client={c} storage={kv} academy="ac1" bus={bus} now={() => NOW} pack={drawing} roadmap={roadmap} batchName="Little Strokes" onOpenPlan={vi.fn()} />);
    await click('Approve my roadmap');
    const p = await loadPath(kv, 'ac1', 'a1');
    expect(p.versions[0]).toMatchObject({ version: 1, curriculumVersion: drawing.version, shared: true });
    expect(seen).toEqual([{ type: 'RoadmapApproved', batchId: 'a1', curriculumVersion: drawing.version, pathVersion: 1 }]);
    expect(btn('Roadmap approved ✓ (teaching path)')).toBeTruthy();
    expect(text()).toContain(`This month we explore: ${roadmap.weeks.map(w => w.theme).join(', ')}.`);
    expect(text()).toContain('Shared with parents of this batch in the app.');
  });
  it('a failed share keeps the approved version on the device and says it is not shared yet', async () => {
    const kv = memKV();
    const c = fakeClient({ publish_teaching_path_versioned: () => ({ data: null, error: { message: 'x' } }) });
    await render(<RoadmapStudioLive client={c} storage={kv} academy="ac1" now={() => NOW} pack={drawing} roadmap={roadmap} batchName="Little Strokes" onOpenPlan={vi.fn()} />);
    await click('Approve my roadmap');
    const p = await loadPath(kv, 'ac1', 'a1');
    expect(p.versions[0].shared).toBeUndefined();
    expect(host.querySelector('[role=alert]')!.textContent).toBe('Roadmap approved and kept on this device. Could not share with parents yet. Approve again to retry.');
  });
  it('a device read failure blocks approval instead of overwriting', async () => {
    const broken: KV = { getItem: async () => { throw new Error('x'); }, setItem: async () => {}, removeItem: async () => {} };
    await render(<RoadmapStudioLive client={fakeClient({})} storage={broken} academy="ac1" now={() => NOW} pack={drawing} roadmap={roadmap} batchName="Little Strokes" onOpenPlan={vi.fn()} />);
    expect(text()).toContain('Your teaching path could not be loaded, so nothing was changed.');
    expect(btn('Approve my roadmap')).toBeNull();
  });
});

// QA P137 on #482 (FIX FIRST): safety, failure feedback, owner filter.
describe('QA-482 HIGH 1: reuse re-checks the STORED plan against every target batch', () => {
  it('a stored 6–8 strength plan is never copied to a 3–5 batch, even when the plan on screen is an all-ages one', async () => {
    const gym = getPack('gymnastics'); const all = packEquipment(gym);
    const strength = studioPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: all, another: [...Array(12).keys()].find(k => studioPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: all, another: k }).plan?.templateId === 'gy-strength')! }).plan!;
    expect(strength.templateId).toBe('gy-strength');
    const c = fakeClient({ save_session_plan: () => ({ data: 1, error: null }) },
      { session_plans: { data: { id: 'p-strength', status: 'approved', version: 1, plan: { ...strength, batchId: 'g1', sessionId: 's-g1' }, source_plan_id: null }, error: null } });
    const gb = [{ id: 'g1', name: 'Big Movers', ageBand: '6-8' as const, equipment: all, sessionId: 's-g1' },
      { id: 'g2', name: 'Tiny Tumblers', ageBand: '3-5' as const, equipment: all, sessionId: 's-g2' },
      { id: 'g3', name: 'Other Movers', ageBand: '6-8' as const, equipment: all, sessionId: 's-g3' }];
    await render(<PlanStudioLive client={c} pack={gym} batches={gb} minutes={45} />);
    // Move the screen to an all-ages plan, so the screen offers every batch; the STORED plan is still the strength circuit.
    for (let k = 0; k < 12 && gym.sessionTemplates.find(t => t.title === host.querySelector('[role=heading][aria-level="2"]')!.textContent)!.ageBands.length < 3; k++) await click('Another idea');
    await click('Reuse for my other batches');
    const drafts = c.calls.filter(x => x.name === 'save_session_plan' && x.args.plan_status === 'draft');
    expect(drafts.map(d => d.args.session)).toEqual(['s-g3']);
    expect(text()).toContain('Not copied to 1 other batch: the saved plan does not fit its age group or equipment.');
  });
});

describe('QA-482 MEDIUM: load failures are reported with a way to retry', () => {
  it('PlanStudioLive says when the saved plan for the class could not be checked', async () => {
    const c = fakeClient({}, { session_plans: { data: null, error: { message: 'x' } } });
    await render(<PlanStudioLive client={c} pack={drawing} batches={batches} minutes={60} />);
    expect(text()).toContain('Could not check for a plan already saved for this class.');
  });
  it('TryThisLive offers Try again after a failed load, and a second load can succeed', async () => {
    let fail = true;
    const c = fakeClient({}, { coach_saved_items: () => fail ? { data: null, error: { message: 'x' } } : { data: [], error: null } });
    await render(<TryThisLive client={c} userId="u1" pack={drawing} coachId="u1" date="2026-12-14" onAddToNextClass={vi.fn()} />);
    expect(text()).toContain('Could not load your ideas.');
    fail = false;
    await click('Try again');
    expect(text()).not.toContain('Could not load your ideas.');
  });
  it('SavedIdeasScreen offers Try again after a failed load', async () => {
    let fail = true;
    const c = fakeClient({}, { coach_saved_items: () => fail ? { data: null, error: { message: 'x' } } : { data: [{ item_id: drawing.activities[0].id, saved_on: '2026-12-14' }], error: null } });
    await render(<SavedIdeasScreen client={c} userId="u1" packs={[drawing]} />);
    expect(text()).toContain('Could not load your ideas.');
    fail = false;
    await click('Try again');
    expect(text()).toContain(drawing.activities[0].title);
  });
});

describe('QA-482 LOW: saved ideas are read for the signed-in coach only', () => {
  it("loadSavedIdeas filters coach_saved_items by user_id", async () => {
    const c = fakeClient({}, { coach_saved_items: { data: [], error: null } });
    await render(<SavedIdeasScreen client={c} userId="u1" packs={[drawing]} />);
    const read = c.reads.find(r => r.table === 'coach_saved_items')!;
    expect(read.filters).toContainEqual(['eq', 'user_id', 'u1']);
  });
});

