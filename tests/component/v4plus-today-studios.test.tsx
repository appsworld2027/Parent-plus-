// @vitest-environment happy-dom
// D2 (QA-E2E, P141; requirements 3.04, 3.05, 3.06, 3.09 destinations): studio actions on the personalised Today open L2's studios (src/space/ui.ts) in place, behind the
// flag. open:plan → PlanStudio for the next class's batch; open:tryThis → TryThisScreen; open:roadmap → RoadmapStudio
// with this month's roadmap; open:insights → InsightsScreen with the glance. Back returns to Today. Without studios
// (or with nothing to show) the action goes to the app as before. Studios are injected; stubs record their props.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { PersonalSpaceTop, type PersonalStudios } from '../../src/today/TodayTop';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 4,
  behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: '2026-12-01T00:00:00.000Z' }, operational: [], page: 'draft', ...over,
});
const seen: Record<string, any> = {};
const stub = (name: string) => (props: any) => { seen[name] = props; return <div><span>{`${name} open`}</span><button aria-label={`${name} back`} onClick={props.onBack}>Back</button></div>; };
const studios: PersonalStudios = { PlanStudio: stub('PlanStudio'), TryThisScreen: stub('TryThisScreen'), RoadmapStudio: stub('RoadmapStudio'), InsightsScreen: stub('InsightsScreen') };
const mount = async (p: Partial<React.ComponentProps<typeof PersonalSpaceTop>> = {}) => {
  await act(async () => { root.render(<PersonalSpaceTop enabled load={async () => input()} onAction={() => {}} onUrgent={() => {}} studios={studios} {...p} />); }); await tick();
};
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); for (const k of Object.keys(seen)) delete seen[k]; });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const feed = () => composeFeed(buildContext(input()));
const tap = async (label: string) => { await act(async () => { el(label)!.click(); }); await tick(); };

describe('D2: studio actions open the studios in place', () => {
  it('"Peek at your plan" → PlanStudio for the next class\'s batch and length; Back returns to Today', async () => {
    await mount();
    await tap('Peek at your plan');
    expect(host.textContent).toContain('PlanStudio open');
    expect(host.textContent).not.toContain('Your next class');
    expect(seen.PlanStudio.batchId).toBe('a1');
    expect(seen.PlanStudio.minutes).toBe(60);
    expect(seen.PlanStudio.pack.code).toBe('drawing');
    expect(seen.PlanStudio.batches.map((b: any) => b.id)).toEqual(['a1', 'a2', 'a3']);
    await tap('PlanStudio back');
    expect(host.textContent).toContain('Your next class');
  });
  it('Try This → TryThisScreen with the coach, today and the idea history', async () => {
    await mount();
    await tap(feed().sections.find(c => c.type === 'tryThis')!.title);
    expect(host.textContent).toContain('TryThisScreen open');
    expect(seen.TryThisScreen).toMatchObject({ coachId: 'coach-ananya', date: '2026-12-14', history: [] });
    expect(seen.TryThisScreen.pack.code).toBe('drawing');
  });
  it('roadmap teaser → RoadmapStudio with this month\'s roadmap for that batch', async () => {
    await mount();
    await tap('A month of creativity awaits');
    expect(host.textContent).toContain('RoadmapStudio open');
    expect(seen.RoadmapStudio.roadmap.batchId).toBe('a1');
    expect(seen.RoadmapStudio.batchName).toBe('Little Strokes 4 PM');
    expect(seen.RoadmapStudio.roadmap.weeks.length).toBeGreaterThan(0);
  });
  it('glance → InsightsScreen with the coaching glance', async () => {
    await mount();
    await tap('A little look at your coaching world');
    expect(host.textContent).toContain('InsightsScreen open');
    expect(seen.InsightsScreen.glance.weeklySessions).toBe(9);
  });
  it('without studios, the action goes to the app (previous behaviour); other actions always do', async () => {
    const actions: string[] = [];
    await mount({ studios: undefined, onAction: a => actions.push(a.type) });
    await tap('Peek at your plan');
    expect(actions).toEqual(['open:plan']);
    await act(async () => { root.unmount(); }); root = createRoot(host);
    const more: string[] = [];
    await mount({ onAction: a => more.push(a.type) });
    await tap('Your own page');
    expect(more).toEqual(['open:page']);
  });
  it('App passes L2\'s studios to the personalised Today (guard)', async () => {
    const { readFileSync } = await import('node:fs');
    const app = readFileSync('App.tsx', 'utf8');
    expect(app).toMatch(/import \{[^}]*PlanStudio[^}]*\} from '\.\/src\/space\/ui'/);
    expect(app.slice(app.indexOf('<PersonalSpaceTop'), app.indexOf('<PersonalSpaceTop') + 3000)).toMatch(/studios=\{\{ PlanStudio, TryThisScreen, RoadmapStudio, InsightsScreen \}\}/);
  });
});

describe('D2 with the real L2 studios (smoke: the props Today builds are what the studios need)', () => {
  it('each studio renders from Today without an error and Back returns', async () => {
    const real = await import('../../src/space/ui');
    const all: PersonalStudios = { PlanStudio: real.PlanStudio, TryThisScreen: real.TryThisScreen, RoadmapStudio: real.RoadmapStudio, InsightsScreen: real.InsightsScreen };
    for (const label of ['Peek at your plan', feed().sections.find(c => c.type === 'tryThis')!.title, 'A month of creativity awaits', 'A little look at your coaching world']) {
      await act(async () => { root.unmount(); }); root = createRoot(host);
      await mount({ studios: all });
      await tap(label);
      expect(host.textContent, label).not.toContain('Your next class');
      expect(host.textContent!.length, label).toBeGreaterThan(20);
      const back = host.querySelector('[aria-label="Back"], [aria-label="Go back"]') as HTMLElement | null;
      expect(back, label).not.toBeNull();
      await act(async () => { back!.click(); }); await tick();
      expect(host.textContent, label).toContain('Your next class');
    }
  });
});
