// @vitest-environment happy-dom
// L13 mount 3 (W4 Growth studio, PR #475): the Today "Something to consider" card (open:possibilities) opens "Imagine the
// possibilities" (prototype route 'growth'); "What could your classes look like?" opens the simulator. "Turn this into a
// batch" hands the draft to the app (V4 batch creation). Behind the shared personalisedSpace flag. Fictional data only.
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
const byLabel = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLElement | null;

const data = (): StudioData => ({ coachId: 'coach-ananya', pack: getPack('drawing'), batches: ananya.batches, sessions: ananya.sessions, history: [], now: NOW, timezone: TZ });
const deps = (): StudioDeps => ({ load: vi.fn(async () => data()), savePlan: vi.fn(async () => ({ ok: true })), markIdea: vi.fn(async () => ({ ok: true })), approveRoadmap: vi.fn(async () => ({ ok: true })) });
const flag = (on: boolean) => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => b;
    b.then = (res: (r: unknown) => unknown) => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: on ? { space: true } : {} }, error: null }).then(res); return b; },
  rpc: async () => ({ data: null, error: null }),
});
async function mount(on: boolean, d = deps(), onNewBatch = vi.fn()) {
  await act(async () => { root.render(<SpaceFlagProvider client={flag(on)} userId="coach-ananya-fictional"><StudioHost route={{ kind: 'growth' }} deps={d} onBack={() => {}} onNewBatch={onNewBatch} /></SpaceFlagProvider>); });
  await tick();
  return { d, onNewBatch };
}
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('Growth studio mount', () => {
  it('open:possibilities opens the growth studio', () => {
    expect(studioRouteFor({ type: 'open:possibilities' })).toEqual({ kind: 'growth' });
  });
  it('flag on: shows "Imagine the possibilities"; the simulator link opens the simulator', async () => {
    await mount(true);
    expect(text()).toContain('Imagine the possibilities');
    const sim = byLabel('What could your classes look like? Explore a simple scenario')!;
    expect(sim).toBeTruthy();
    await act(async () => { sim.click(); }); await tick();
    expect(text()).not.toContain('Imagine the possibilities');
    expect(text()).toContain('Batches');
  });
  it('Turn this into a batch hands the draft to the app', async () => {
    const { onNewBatch } = await mount(true);
    const turn = [...host.querySelectorAll('[role=button]')].find(b => /batch/i.test(b.getAttribute('aria-label') ?? '') && /turn/i.test(b.getAttribute('aria-label') ?? '')) as HTMLElement | undefined;
    expect(turn, 'a "turn into a batch" button').toBeTruthy();
    await act(async () => { turn!.click(); }); await tick();
    expect(onNewBatch).toHaveBeenCalledWith(expect.objectContaining({ saved: false, name: expect.any(String) }));
  });
  it('flag off: nothing loads or renders', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    const { d } = await mount(false);
    expect(host.innerHTML).toBe('');
    expect(d.load).not.toHaveBeenCalled();
  });
});

describe('holiday read failure is visible on the roadmap', () => {
  it('shows a plain note when holidays could not be loaded', async () => {
    const d = deps(); (d.load as ReturnType<typeof vi.fn>).mockResolvedValue({ ...data(), holidaysUnavailable: true });
    await act(async () => { root.render(<SpaceFlagProvider client={flag(true)} userId="coach-ananya-fictional"><StudioHost route={{ kind: 'roadmap', batchId: ananya.batches[0].id }} deps={d} onBack={() => {}} /></SpaceFlagProvider>); });
    await tick();
    expect(text()).toContain('Your holidays could not be loaded');
  });
  it('shows no note when holidays loaded', async () => {
    await act(async () => { root.render(<SpaceFlagProvider client={flag(true)} userId="coach-ananya-fictional"><StudioHost route={{ kind: 'roadmap', batchId: ananya.batches[0].id }} deps={deps()} onBack={() => {}} /></SpaceFlagProvider>); });
    await tick();
    expect(text()).not.toContain('Your holidays could not be loaded');
  });
});
