// @vitest-environment happy-dom
// Lane L11: 11.12 (the plan studio says what the suggestion follows) and 13.09 (the roadmap studio continues from the last
// four weeks) through the mounted studios. Fictional data; engines are real, storage is injected.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { getPack } from '../../src/curriculum';
import { SpaceFlagProvider, StudioHost, type StudioData, type StudioDeps } from '../../src/space/mount';
import { buildPlan } from '../../src/teaching';
import { ananya, NOW, TZ, weekly } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const text = () => host.textContent ?? '';
const btn = (label: string) => host.querySelector(`[role=button][aria-label="${label}"]`) as HTMLElement | null;
const click = async (label: string) => { const b = btn(label); expect(b, label).toBeTruthy(); await act(async () => { b!.click(); }); await tick(); };
const drawing = getPack('drawing');
const last = buildPlan({ pack: drawing, minutes: 60, templateId: 'dr-colour-mixing', batchId: 'a1' });
const taught = weekly('a1', [1, 3, 5], '16:00', 60, '2026-11-23', 21); // three weeks of classes already finished before NOW

const data = (over: Partial<StudioData> = {}): StudioData => ({ coachId: 'coach-ananya', pack: drawing, batches: ananya.batches, sessions: ananya.sessions, history: [], now: NOW, timezone: TZ, ...over });
const deps = (d: StudioData): StudioDeps => ({ load: vi.fn(async () => d), savePlan: vi.fn(async () => ({ ok: true })), markIdea: vi.fn(async () => ({ ok: true })), approveRoadmap: vi.fn(async () => ({ ok: true })) });
const flag = () => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => b;
    b.then = (res: (r: unknown) => unknown) => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: { space: true } }, error: null }).then(res); return b; },
  rpc: async () => ({ data: null, error: null }),
});
async function mount(route: Parameters<typeof StudioHost>[0]['route'], d: StudioDeps) {
  await act(async () => { root.render(<SpaceFlagProvider client={flag()} userId="coach-ananya-fictional"><StudioHost route={route} deps={d} onBack={vi.fn()} /></SpaceFlagProvider>); });
  await tick();
}
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('11.12 plan studio: what the suggestion follows', () => {
  it('names the roadmap week and the plan last approved for the batch, and does not repeat that plan', async () => {
    await mount({ kind: 'plan', batchId: 'a1' }, deps(data({ lastApproved: { a1: last } })));
    expect(text()).toMatch(/Follows week \d of your roadmap · after /);
    expect(text()).toContain(`after ${last.title}`);
    expect(text()).not.toMatch(new RegExp(`${last.title}\\s*60 minutes`)); // the banner title is another plan
  });
  it('with nothing approved yet it still names the week (no "after")', async () => {
    await mount({ kind: 'plan', batchId: 'a1' }, deps(data()));
    expect(text()).toMatch(/Follows week \d of your roadmap/);
    expect(text()).not.toContain('· after ');
  });
  it('a stored plan from another subject is ignored, never shown as the last plan', async () => {
    const other = buildPlan({ pack: getPack('maths'), minutes: 60, batchId: 'a1' });
    await mount({ kind: 'plan', batchId: 'a1' }, deps(data({ lastApproved: { a1: other } })));
    expect(text()).not.toContain(`after ${other.title}`);
  });
  it('"Another idea" leaves the continuity line off (it is no longer the first suggestion)', async () => {
    await mount({ kind: 'plan', batchId: 'a1' }, deps(data({ lastApproved: { a1: last } })));
    await click('Another idea');
    expect(text()).not.toContain('· after ');
  });
});

describe('13.09 roadmap studio: continue from the last four weeks', () => {
  it('no finished classes in the last four weeks → no continue button', async () => {
    await mount({ kind: 'roadmap', batchId: 'a1' }, deps(data()));
    expect(text()).toContain('Your next four weeks');
    expect(btn('Continue from my last four weeks')).toBeNull();
  });
  it('finished classes → the button continues the roadmap: carried-over weeks and a plain-words note', async () => {
    await mount({ kind: 'roadmap', batchId: 'a1' }, deps(data({ sessions: [...ananya.sessions, ...taught] })));
    expect(btn('Continue from my last four weeks')).toBeTruthy();
    await click('Continue from my last four weeks');
    expect(text()).toContain('Continues from your last four weeks');
    expect(btn('Continue from my last four weeks')).toBeNull();
    expect(text()).toContain('Approve my roadmap');
  });
  it('a failed approval after continuing keeps the continued roadmap on screen with the error', async () => {
    const d = deps(data({ sessions: [...ananya.sessions, ...taught] }));
    (d.approveRoadmap as ReturnType<typeof vi.fn>).mockResolvedValueOnce({ ok: false, error: 'Could not approve. Try again.' });
    await mount({ kind: 'roadmap', batchId: 'a1' }, d);
    await click('Continue from my last four weeks');
    await click('Approve my roadmap');
    expect(text()).toContain('Could not approve. Try again.');
    expect(text()).toContain('Continues from your last four weeks');
  });
});

// 11.11 (G1-VISUAL Highs: "Reuse for my other batches" missing): the mounted plan studio reuses the STORED approved plan.
describe('11.11 plan studio: Reuse for my other batches', () => {
  const stored = { id: 'plan-1', plan: last };
  const reuseDeps = (over: Partial<StudioDeps> = {}, d: StudioData = data()) => ({
    ...deps(d), loadApprovedPlan: vi.fn(async () => stored), reusePlan: vi.fn(async () => ({ ok: true })), ...over,
  }) as StudioDeps;
  const upcomingOf = (batchId: string) => ananya.sessions.filter(s => s.batch_id === batchId && Date.parse(s.starts_at) > NOW.getTime())[0].id;
  it('with no stored approved plan, says to use the plan first and copies nothing', async () => {
    const d = reuseDeps({ loadApprovedPlan: vi.fn(async () => null) });
    await mount({ kind: 'plan', batchId: 'a1' }, d);
    await click('Reuse for my other batches');
    expect(text()).toContain('Use this plan first, then reuse it.');
    expect(d.reusePlan).not.toHaveBeenCalled();
  });
  it('copies the stored plan as a draft to each other batch of the same subject with an upcoming class', async () => {
    const d = reuseDeps();
    await mount({ kind: 'plan', batchId: 'a1' }, d);
    await click('Use this plan');
    await click('Reuse for my other batches');
    expect(d.reusePlan).toHaveBeenCalledTimes(2);
    expect(d.reusePlan).toHaveBeenCalledWith('plan-1', { batchId: 'a2', sessionId: upcomingOf('a2'), pack: 'drawing' });
    expect(d.reusePlan).toHaveBeenCalledWith('plan-1', { batchId: 'a3', sessionId: upcomingOf('a3'), pack: 'drawing' });
    expect(text()).toContain('Saved as a draft for 2 other batches.');
  });
  it('a batch of another subject is never given the plan', async () => {
    const d = reuseDeps({}, data({ packOf: { a1: 'drawing', a2: 'drawing', a3: 'maths' } }));
    await mount({ kind: 'plan', batchId: 'a1' }, d);
    await click('Use this plan');
    await click('Reuse for my other batches');
    expect(d.reusePlan).toHaveBeenCalledTimes(1);
    expect(d.reusePlan).toHaveBeenCalledWith('plan-1', expect.objectContaining({ batchId: 'a2' }));
  });
  it('a failed copy says which batches could not be saved and keeps the studio usable', async () => {
    const d = reuseDeps({ reusePlan: vi.fn(async () => ({ ok: false, error: 'x' })) });
    await mount({ kind: 'plan', batchId: 'a1' }, d);
    await click('Use this plan');
    await click('Reuse for my other batches');
    expect(text()).toContain('2 other batches could not be saved. Try again.');
    expect(btn('Reuse for my other batches')).toBeTruthy();
  });
  it('a batch with no upcoming class is skipped and the message says so', async () => {
    const noA3 = data({ sessions: ananya.sessions.filter(s => s.batch_id !== 'a3') });
    const d = reuseDeps({}, noA3);
    await mount({ kind: 'plan', batchId: 'a1' }, d);
    await click('Use this plan');
    await click('Reuse for my other batches');
    expect(d.reusePlan).toHaveBeenCalledTimes(1);
    expect(text()).toContain('Saved as a draft for 1 other batch.');
  });
});

// 13.05 / 13.07 (G1-VISUAL High: "Adapt for age and level" missing on the roadmap): the coach tells the studio the group's age
// and level; the roadmap is rebuilt for THAT age group only (a pack never schedules another group's activities).
import { arjun } from '../v4plus/fixtures';
describe('13.x roadmap studio: Adapt for age and level', () => {
  const gym = getPack('gymnastics');
  const gdata = (): StudioData => ({ coachId: 'coach-arjun', pack: gym, batches: arjun.batches, sessions: arjun.sessions, history: [], now: NOW, timezone: TZ });
  const themes = (code: string) => gym.roadmaps.find(r => r.id === code)!.weeks.map(w => w.theme);
  it('is offered on the roadmap; tapping it shows age group and level choices', async () => {
    await mount({ kind: 'roadmap', batchId: 'g1' }, deps(gdata()));
    expect(btn('Adapt for age and level')).toBeTruthy();
    await click('Adapt for age and level');
    expect(text()).toContain('Age group');
    expect(text()).toContain('Level');
  });
  it('choosing the 3–5 age group shows the preschool roadmap themes and none of the older group’s', async () => {
    await mount({ kind: 'roadmap', batchId: 'g1' }, deps(gdata()));
    await click('Adapt for age and level');
    await click('3–5 years');
    const pre = themes('gy-month-preschool'), older = themes('gy-month-1').filter(t => !pre.includes(t));
    const values = [...host.querySelectorAll('input')].map(i => (i as HTMLInputElement).value);
    expect(values).toEqual(expect.arrayContaining([pre[0]]));
    for (const t of older) expect(values).not.toContain(t);
  });
  it('choosing an age group no roadmap is made for says so instead of showing another age’s roadmap', async () => {
    const noTeens = { ...gym, roadmaps: gym.roadmaps.filter(r => !r.ageBands.includes('13+')) };
    const d = deps({ ...gdata(), pack: noTeens });
    await mount({ kind: 'roadmap', batchId: 'g1' }, d);
    await click('Adapt for age and level');
    await click('13+ years');
    expect(text()).toContain('There is no roadmap for this age group yet.');
  });
  it('a level choice is kept (pressed) and the roadmap still opens', async () => {
    await mount({ kind: 'roadmap', batchId: 'g1' }, deps(gdata()));
    await click('Adapt for age and level');
    await click('Beginner');
    expect(btn('Beginner')?.getAttribute('aria-pressed')).toBe('true');
    expect(text()).toContain('Your next four weeks');
  });
});

// 13.05: tapping a roadmap row opens THAT class's plan (its template, its class), not the batch's next class.
describe('13.05 roadmap row opens its own plan', () => {
  it('the plan studio opens on the tapped row’s template and saves to the tapped class', async () => {
    const d = deps(data());
    await mount({ kind: 'roadmap', batchId: 'a1' }, d);
    const buttons = [...host.querySelectorAll('[role=button]')].filter(b => (b.getAttribute('aria-label') ?? '').startsWith('Open session plan for '));
    expect(buttons.length).toBeGreaterThan(3);
    const last = buttons[buttons.length - 1] as HTMLElement; // a late row: a different week's template than the batch's first suggestion
    const label = last.getAttribute('aria-label')!.replace('Open session plan for ', '');
    await act(async () => { last.click(); }); await tick();
    expect(text()).toContain('Your suggested session');
    expect(text()).toContain('From your roadmap · ' + label);
    await click('Use this plan');
    expect(d.savePlan).toHaveBeenCalledWith(expect.objectContaining({ batchId: 'a1', sessionId: expect.any(String) }));
    const saved = (d.savePlan as ReturnType<typeof vi.fn>).mock.calls[0][0];
    const row = (await import('../../src/teaching')).buildRoadmap({ pack: drawing, batchId: 'a1', sessions: ananya.sessions.filter(x => x.batch_id === 'a1'), now: NOW, timezone: TZ }).weeks.flatMap(w => w.sessions).find(x => x.label === label)!;
    expect(saved.sessionId).toBe(row.sessionId);
    expect(saved.templateId).toBe(row.templateId);
  });
});

// 12.06: "Save to My ideas" is reachable: Try this → My saved ideas lists the saved ideas (25 a page); opening one shows it.
describe('12.06 saved ideas are reachable from Try this', () => {
  const ids = drawing.activities.slice(0, 2).map(a => a.id);
  const withSaved = (over: Partial<StudioDeps> = {}) => ({ ...deps(data()), loadSavedIdeas: vi.fn(async (page: number) => ({ ok: true, ids: page === 0 ? ids : [], more: false })), ...over }) as StudioDeps;
  it('lists the saved ideas, newest first, and an id no longer in any pack is left out', async () => {
    const d = withSaved({ loadSavedIdeas: vi.fn(async () => ({ ok: true, ids: ['gone-from-packs', ...ids], more: false })) });
    await mount({ kind: 'tryThis' }, d);
    await click('My saved ideas');
    expect(text()).toContain('Your saved ideas');
    for (const id of ids) expect(text()).toContain(drawing.activities.find(a => a.id === id)!.title);
    expect(text()).not.toContain('gone-from-packs');
  });
  it('empty: says how to save one', async () => {
    await mount({ kind: 'tryThis' }, withSaved({ loadSavedIdeas: vi.fn(async () => ({ ok: true, ids: [], more: false })) }));
    await click('My saved ideas');
    expect(text()).toContain('Save ideas you love and find them here.');
  });
  it('a failed load says so and can be retried', async () => {
    const load = vi.fn().mockResolvedValueOnce({ ok: false, ids: [], more: false, error: 'Could not load your ideas.' }).mockResolvedValue({ ok: true, ids, more: false });
    await mount({ kind: 'tryThis' }, withSaved({ loadSavedIdeas: load }));
    await click('My saved ideas');
    expect(text()).toContain('Could not load your ideas.');
    await click('Try again');
    expect(text()).toContain(drawing.activities.find(a => a.id === ids[0])!.title);
  });
  it('Open idea shows that idea on the Try this screen', async () => {
    await mount({ kind: 'tryThis' }, withSaved());
    await click('My saved ideas');
    const title = drawing.activities.find(a => a.id === ids[1])!.title;
    await click(`Open ${title}`);
    expect(text()).toContain('Try this out');
    expect(text()).toContain(title);
  });
  it('without the dependency the link is not shown (the screen never offers what cannot load)', async () => {
    await mount({ kind: 'tryThis' }, deps(data()));
    expect(btn('My saved ideas')).toBeNull();
  });
});

// QA P157 (#527) MEDIUM: the reuse safety re-check runs on the STORED plan for every target, at mount level.
describe('11.11 reuse re-checks the stored plan against each target batch (gymnastics)', () => {
  const gym = getPack('gymnastics');
  const risky = gym.sessionTemplates.find(t => t.equipment.includes('cones') && t.ageBands.includes('6-8'))!;
  const storedRisky = buildPlan({ pack: gym, minutes: 45, templateId: risky.id, ageBand: '6-8', equipment: ['open floor space', 'mats', 'cones'], batchId: 'g1' });
  const gdata = (): StudioData => ({ coachId: 'coach-arjun', pack: gym, batches: arjun.batches, sessions: arjun.sessions, history: [], now: NOW, timezone: TZ });
  it('a target with no declared age or kit is never given a plan that needs both; the note says so and nothing is saved for it', async () => {
    const d = { ...deps(gdata()), loadApprovedPlan: vi.fn(async () => ({ id: 'gp1', plan: storedRisky })), reusePlan: vi.fn(async () => ({ ok: true })) } as StudioDeps;
    await mount({ kind: 'plan', batchId: 'g1' }, d);
    await click('6–8 years'); await click('open floor space'); await click('mats');
    await click('Use this plan');
    await click('Reuse for my other batches');
    expect(d.reusePlan).not.toHaveBeenCalled();
    expect(text()).toContain('Not copied to 1 other batch: the saved plan does not fit its age group or equipment.');
    expect(text()).not.toContain('Saved as a draft for 1 other batch');
  });
});

// QA P157 LOW: adapting for another age group drops a continued roadmap (it was built for the old group).
describe('13.09 × 13.x adapting clears the continued roadmap', () => {
  it('after Adapt the "Continues from…" note is gone and Continue is offered again', async () => {
    await mount({ kind: 'roadmap', batchId: 'a1' }, deps(data({ sessions: [...ananya.sessions, ...taught] })));
    await click('Continue from my last four weeks');
    expect(text()).toContain('Continues from your last four weeks');
    await click('Adapt for age and level');
    await click('6–8 years');
    expect(text()).not.toContain('Continues from your last four weeks');
    expect(btn('Continue from my last four weeks')).toBeTruthy();
  });
});
