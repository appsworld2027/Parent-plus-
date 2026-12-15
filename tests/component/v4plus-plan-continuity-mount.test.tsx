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
