// @vitest-environment happy-dom
// V4+ lane sched, mount 6b (rows 4.07, 4.10): "Need a different time?" (L12 #473) opens from a scheduled class and from the
// studio route 'scheduleChange'. Behind the shared personalisedSpace flag. Choosing a suggestion hands the slot back; the
// class form prefilled with it needs the coach's own save. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { getPack } from '../../src/curriculum';
import { slotToDraftTimes } from '../../src/classes/scheduleChangeModelV4plus';
import { SpaceFlagProvider, SpaceTimeEntry, StudioHost, type StudioData, type StudioDeps } from '../../src/space/mount';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const text = () => host.textContent ?? '';
const cancelled = ananya.sessions.find(s => s.batch_id === 'a1' && s.starts_at === '2026-12-16T10:30:00.000Z')!;
const data = (over: Partial<StudioData> = {}): StudioData => ({ coachId: 'c', pack: getPack('drawing'), batches: ananya.batches, sessions: ananya.sessions, history: [], now: NOW, timezone: TZ, ...over });
const deps = (d: Partial<StudioData> = {}): StudioDeps => ({ load: vi.fn(async () => data(d)), savePlan: vi.fn(async () => ({ ok: true })), markIdea: vi.fn(async () => ({ ok: true })), approveRoadmap: vi.fn(async () => ({ ok: true })) });
const flag = (on: boolean) => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => b;
    b.then = (res: (r: unknown) => unknown) => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: on ? { space: true } : {} }, error: null }).then(res); return b; },
  rpc: async () => ({ data: null, error: null }),
});
const render = async (on: boolean, el: React.ReactNode) => { await act(async () => { root.render(<SpaceFlagProvider client={flag(on)} userId="coach-ananya-fictional">{el}</SpaceFlagProvider>); }); await tick(); };
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('studio route scheduleChange', () => {
  it('flag on: shows the screen with suggestions "for your approval"', async () => {
    await render(true, <StudioHost route={{ kind: 'scheduleChange', sessionId: cancelled.id }} deps={deps()} onBack={() => {}} />);
    expect(text()).toContain('Need a different time?');
    expect(text()).toContain('Suggested for your approval');
    expect(text()).toContain('Thursday, 17 Dec · 16:00–17:00');
  });
  it('flag off: renders nothing and loads nothing', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    const d = deps();
    await render(false, <StudioHost route={{ kind: 'scheduleChange', sessionId: cancelled.id }} deps={d} onBack={() => {}} />);
    expect(text()).toBe(''); expect(d.load).not.toHaveBeenCalled();
  });
  it('choosing a suggestion hands the slot to the app and saves nothing', async () => {
    const d = deps(); const chosen = vi.fn();
    await render(true, <StudioHost route={{ kind: 'scheduleChange', sessionId: cancelled.id }} deps={d} onBack={() => {}} onChooseSlot={chosen} />);
    await act(async () => { (host.querySelector('[aria-label="Choose Thursday, 17 Dec · 16:00–17:00 (for your approval)"]') as HTMLElement).click(); });
    expect(chosen).toHaveBeenCalledTimes(1);
    expect(chosen.mock.calls[0][0]).toMatchObject({ batchId: 'a1', date: '2026-12-17', from: '16:00', to: '17:00' });
    expect(d.savePlan).not.toHaveBeenCalled();
  });
  it('a failed load says so and offers Try again', async () => {
    const d = deps(); (d.load as ReturnType<typeof vi.fn>).mockRejectedValueOnce(new Error('x'));
    await render(true, <StudioHost route={{ kind: 'scheduleChange', sessionId: cancelled.id }} deps={d} onBack={() => {}} />);
    expect(text()).toContain('Could not load this right now.');
    await act(async () => { (host.querySelector('[aria-label="Try again"]') as HTMLElement).click(); }); await tick();
    expect(text()).toContain('Need a different time?');
  });
  it('an unknown class says it is no longer on the schedule', async () => {
    await render(true, <StudioHost route={{ kind: 'scheduleChange', sessionId: 'gone' }} deps={deps()} onBack={() => {}} />);
    expect(text()).toContain('This class is no longer on your schedule.');
  });
  it('a failed holiday read shows the note so a holiday slot is not trusted blindly', async () => {
    await render(true, <StudioHost route={{ kind: 'scheduleChange', sessionId: cancelled.id }} deps={deps({ holidaysUnavailable: true })} onBack={() => {}} />);
    expect(text()).toContain('Your holidays could not be loaded');
  });
});

describe('SpaceTimeEntry (the class screen button)', () => {
  it('flag on: a button that opens the screen', async () => {
    const open = vi.fn();
    await render(true, <SpaceTimeEntry onOpen={open} />);
    await act(async () => { (host.querySelector('[aria-label="Need a different time?"]') as HTMLElement).click(); });
    expect(open).toHaveBeenCalledTimes(1);
  });
  it('flag off: nothing', async () => { process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off'; await render(false, <SpaceTimeEntry onOpen={() => {}} />); expect(text()).toBe(''); });
});

describe('slotToDraftTimes (class form prefill)', () => {
  it('uses the slot date and start/end time', () => {
    expect(slotToDraftTimes({ batchId: 'a1', date: '2026-12-17', from: '16:00', to: '17:00', starts_at: '', ends_at: '', label: '', note: 'for your approval' } as never))
      .toEqual({ startDate: '2026-12-17', startTime: '16:00', endDate: '2026-12-17', endTime: '17:00' });
  });
  it('a class that ends after midnight ends on the next day', () => {
    expect(slotToDraftTimes({ batchId: 'a1', date: '2026-12-17', from: '23:30', to: '00:30', starts_at: '', ends_at: '', label: '', note: 'for your approval' } as never).endDate).toBe('2026-12-18');
  });
});
