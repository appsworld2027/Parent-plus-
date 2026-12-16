// @vitest-environment happy-dom
// L13 mount 2 (W2.4 studios, PR #452): the Today cards' actions open the studios (V4+ prototype: next class → plan,
// Try this card → idea, roadmap teaser → roadmap, glance → overview). Behind the shared personalisedSpace flag; flag off →
// nothing loads or renders. Data and saving go through injected deps (services in src/space/mount/service.ts).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { getPack } from '../../src/curriculum';
import { SpaceFlagProvider, StudioHost, studioRouteFor, type StudioData, type StudioDeps } from '../../src/space/mount';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const text = () => host.textContent ?? '';
const btn = (label: string) => host.querySelector(`[role=button][aria-label="${label}"]`) as HTMLElement | null;
const click = async (label: string) => { const b = btn(label); expect(b, label).toBeTruthy(); await act(async () => { b!.click(); }); await tick(); };

const data = (): StudioData => ({ coachId: 'coach-ananya', pack: getPack('drawing'), batches: ananya.batches, sessions: ananya.sessions, history: [], now: NOW, timezone: TZ });
const deps = (over: Partial<StudioDeps> = {}): StudioDeps => ({
  load: vi.fn(async () => data()),
  savePlan: vi.fn(async () => ({ ok: true })),
  markIdea: vi.fn(async () => ({ ok: true })),
  approveRoadmap: vi.fn(async () => ({ ok: true })),
  ...over,
});
const flag = (on: boolean) => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => b;
    b.then = (res: (r: unknown) => unknown) => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: on ? { space: true } : {} }, error: null }).then(res); return b; },
  rpc: async () => ({ data: null, error: null }),
});
async function mount(route: Parameters<typeof StudioHost>[0]['route'], d: StudioDeps, on = true, onBack = vi.fn()) {
  await act(async () => { root.render(<SpaceFlagProvider client={flag(on)} userId="coach-ananya-fictional"><StudioHost route={route} deps={d} onBack={onBack} /></SpaceFlagProvider>); });
  await tick();
  return onBack;
}
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('studioRouteFor: which Today actions open a studio', () => {
  it('maps plan, try this, roadmap and insights; leaves the V4 screens (page, students) to the app', () => {
    expect(studioRouteFor({ type: 'open:plan', sessionId: 's1' })).toEqual({ kind: 'plan', sessionId: 's1' });
    expect(studioRouteFor({ type: 'open:tryThis', activityId: 'x' })).toEqual({ kind: 'tryThis', ideaId: 'x' }); // VIS-06: the card's idea opens (L2, #502 follow-up)
    expect(studioRouteFor({ type: 'open:roadmap', batchId: 'a1' })).toEqual({ kind: 'roadmap', batchId: 'a1' });
    expect(studioRouteFor({ type: 'open:insights' })).toEqual({ kind: 'insights' });
    expect(studioRouteFor({ type: 'open:page' })).toBeNull();
    expect(studioRouteFor({ type: 'open:students' })).toBeNull(); // open:possibilities opens growth since mount 3
  });
});

describe('StudioHost (flag on)', () => {
  it('plan: opens "Your suggested session" on the session\'s batch; Use this plan saves it', async () => {
    const d = deps();
    const session = ananya.sessions.find(s => s.batch_id === 'a2' && Date.parse(s.starts_at) > NOW.getTime())!;
    await mount({ kind: 'plan', sessionId: session.id }, d);
    expect(text()).toContain('Your suggested session');
    expect(text().toUpperCase()).toContain('SKETCHING JUNIORS');
    await click('Use this plan');
    expect(d.savePlan).toHaveBeenCalledTimes(1);
    expect(d.savePlan).toHaveBeenCalledWith(expect.objectContaining({ batchId: 'a2', sessionId: session.id }));
    expect(text()).toContain('Saved to your next class ✓');
  });
  it('plan: a failed save says so and is not shown as saved', async () => {
    const d = deps({ savePlan: vi.fn(async () => ({ ok: false, error: 'Could not save. Try again.' })) });
    await mount({ kind: 'plan' }, d);
    await click('Use this plan');
    expect(text()).toContain('Could not save. Try again.');
    expect(text()).not.toContain('Saved to your next class ✓');
  });
  it('try this: opens "Try this out"; Save idea stores the mark; Add to my next class opens the plan with the idea', async () => {
    const d = deps();
    await mount({ kind: 'tryThis' }, d);
    expect(text()).toContain('Try this out');
    await click('Save idea');
    expect(d.markIdea).toHaveBeenCalledWith(expect.any(String), 'saved', expect.any(String));
    await click('Add to my next class');
    expect(text()).toContain('Your suggested session');
    await click('Use this plan'); // the idea's plan goes to the next class of that batch
    const next = ananya.sessions.filter(s => Date.parse(s.starts_at) >= NOW.getTime()).sort((x, y) => x.starts_at.localeCompare(y.starts_at))[0];
    expect(d.savePlan).toHaveBeenCalledWith(expect.objectContaining({ batchId: next.batch_id, sessionId: next.id }));
  });
  it('roadmap: opens "Your next four weeks"; Approve my roadmap approves through deps', async () => {
    const d = deps();
    await mount({ kind: 'roadmap', batchId: 'a1' }, d);
    expect(text()).toContain('Your next four weeks');
    await click('Approve my roadmap');
    expect(d.approveRoadmap).toHaveBeenCalledTimes(1);
    expect(text()).toContain('Roadmap approved ✓ (teaching path)');
  });
  it('insights: opens "Your coaching at a glance"; Back calls onBack', async () => {
    const onBack = await mount({ kind: 'insights' }, deps());
    expect(text()).toContain('Your coaching at a glance');
    await click('Back');
    expect(onBack).toHaveBeenCalledTimes(1);
  });
  it('a failed load shows an honest error with Try again and Back (no crash, no partial studio)', async () => {
    const d = deps({ load: vi.fn(async () => { throw new Error('offline'); }) });
    await mount({ kind: 'insights' }, d);
    expect(text()).toContain('Could not load this right now.');
    expect(btn('Try again')).toBeTruthy();
    expect(text()).not.toContain('Your coaching at a glance');
  });
});

describe('StudioHost (flag off)', () => {
  it('renders nothing and loads nothing', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    const d = deps();
    await mount({ kind: 'plan' }, d, false);
    expect(host.innerHTML).toBe('');
    expect(d.load).not.toHaveBeenCalled();
  });
});

describe('QA P145 on #487: per-batch pack and roadmap safety', () => {
  // Drawing is the primary pack; batch a1 is a gymnastics batch (persona.batchExpertise).
  const mixed = (): StudioData => ({ ...data(), packOf: { a1: 'gymnastics', a2: 'drawing', a3: 'drawing' } });
  it('HIGH 2: the roadmap of a gymnastics batch is a gymnastics roadmap, not the primary pack', async () => {
    await mount({ kind: 'roadmap', batchId: 'a1' }, deps({ load: vi.fn(async () => mixed()) }));
    expect(text()).toContain('A proposed gymnastics roadmap');
    expect(text()).not.toContain('A proposed drawing roadmap');
  });
  it('HIGH 1: a physical roadmap with unknown age and equipment is not approved or shared; the reason is shown', async () => {
    const d = deps({ load: vi.fn(async () => mixed()) });
    await mount({ kind: 'roadmap', batchId: 'a1' }, d);
    await click('Approve my roadmap');
    expect(d.approveRoadmap).not.toHaveBeenCalled();
    expect(text()).toContain('Some classes in this roadmap do not fit your group’s age or equipment yet.');
    expect(text()).not.toContain('Roadmap approved ✓');
  });
  it('MEDIUM 3: Add to my next class picks the next class of a batch with the idea’s pack', async () => {
    const d = deps({ load: vi.fn(async () => mixed()) });
    await mount({ kind: 'tryThis' }, d);
    await click('Add to my next class');
    await click('Use this plan');
    const next = ananya.sessions.filter(s => s.batch_id !== 'a1' && Date.parse(s.starts_at) >= NOW.getTime()).sort((x, y) => x.starts_at.localeCompare(y.starts_at))[0];
    expect(d.savePlan).toHaveBeenCalledWith(expect.objectContaining({ batchId: next.batch_id, sessionId: next.id, pack: 'drawing' }));
    expect(next.batch_id).not.toBe('a1');
  });
});

describe('QA P145 MEDIUM pin: Add to my next class lists only batches of the idea’s pack', () => {
  const mixed = (): StudioData => ({ ...data(), packOf: { a1: 'gymnastics', a2: 'drawing', a3: 'drawing' } });
  it('the plan studio offers the drawing batches only (not the gymnastics batch)', async () => {
    await mount({ kind: 'tryThis' }, deps({ load: vi.fn(async () => mixed()) }));
    await click('Add to my next class');
    expect(btn('Sketching Juniors 5 PM')).toBeTruthy();
    expect(btn('Drawing Club 6 PM')).toBeTruthy();
    expect(btn('Little Strokes 4 PM')).toBeNull();
  });
  it('empty state: no batch teaches the idea’s pack → an honest message and Back, no plan', async () => {
    const onBack = vi.fn();
    const all = (): StudioData => ({ ...data(), packOf: { a1: 'gymnastics', a2: 'gymnastics', a3: 'gymnastics' } });
    await mount({ kind: 'tryThis' }, deps({ load: vi.fn(async () => all()) }), true, onBack);
    await click('Add to my next class');
    expect(text()).toContain('None of your batches teaches drawing yet, so this idea has no class to join.');
    expect(text()).not.toContain('Your suggested session');
    expect(btn('Back')).toBeTruthy();
  });
  it('LOW: switching batch inside the plan studio before Use saves the plan for that batch’s next class', async () => {
    const d = deps();
    await mount({ kind: 'plan' }, d);
    await click('Drawing Club 6 PM');
    await click('Use this plan');
    const next = ananya.sessions.filter(s => s.batch_id === 'a3' && Date.parse(s.starts_at) >= NOW.getTime()).sort((x, y) => x.starts_at.localeCompare(y.starts_at))[0];
    expect(d.savePlan).toHaveBeenCalledWith(expect.objectContaining({ batchId: 'a3', sessionId: next.id }));
  });
});
