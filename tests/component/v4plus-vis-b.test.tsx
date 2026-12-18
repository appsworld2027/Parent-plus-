// @vitest-environment happy-dom
// VIS-B (G+1 visual comparison VIS-05..VIS-10, Medium and Low rows): plan stage numbers and Title-case "Look for",
// roadmap subtitle and "your next class" label, insights accent bars and "Explore possibilities", and the "Make it
// yours" provenance pills, Specialisation / Also teaches rows, avatar preview and footnote.
// Reference: prototype docs/product/coach-v4plus/prototype/coach-plus-prototype-v4plus.html. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPack } from '../../src/curriculum';
import { buildRoadmap } from '../../src/teaching';
import { coachingGlance } from '../../src/insights';
import { InsightsScreen, PlanStudio, RoadmapStudio } from '../../src/space/ui';
import { PersonaSettings } from '../../src/space/PersonaSettings';
import { ananya, NOW, TZ, weekly } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const drawing = getPack('drawing');
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const btn = (label: string) => host.querySelector(`[role=button][aria-label="${label}"]`) as HTMLElement | null;
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
beforeEach(() => { process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on'; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; });

describe('VIS-05/10 plan studio', () => {
  const batches = [{ id: 'a1', name: 'Little Strokes', when: 'Monday, 14 Dec · 4:00 PM–5:00 PM' }];
  it('VIS-05 #4: every stage shows its number (1 to 4) beside its editable title', async () => {
    await render(<PlanStudio pack={drawing} batches={batches} minutes={60} onUse={vi.fn()} />);
    const nums = [...host.querySelectorAll('[data-testid="stage-number"]')].map(n => n.textContent);
    expect(nums).toEqual(['1', '2', '3', '4']);
  });
  it('VIS-05 #7 / VIS-10 #7: "Look for" items start with a capital letter, each item on its own', async () => {
    await render(<PlanStudio pack={drawing} batches={batches} minutes={60} onUse={vi.fn()} />);
    const line = [...host.querySelectorAll('div')].map(d => d.textContent ?? '').find(t => /^[A-Z][^·]*( · [A-Z][^·]*)+$/.test(t) && !t.includes('minutes'));
    expect(line, text()).toBeTruthy();
    expect(text()).not.toMatch(/Look for[a-z]/);
  });
  it('VIS-05 #2: the kicker keeps the class time range the host passes', async () => {
    await render(<PlanStudio pack={drawing} batches={batches} minutes={60} onUse={vi.fn()} />);
    expect(text()).toContain('DRAWING · LITTLE STROKES · MONDAY, 14 DEC · 4:00 PM–5:00 PM');
  });
});

describe('VIS-07 roadmap studio', () => {
  const roadmap = buildRoadmap({ pack: drawing, batchId: 'a1', sessions: weekly('a1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ });
  const props = { pack: drawing, roadmap, batchName: 'Little Strokes', onApprove: vi.fn(), onOpenPlan: vi.fn() };
  it('#1 the subtitle names the subject and the batch', async () => {
    await render(<RoadmapStudio {...props} />);
    expect(text()).toMatch(/\d+ suggested sessions for Drawing · Little Strokes/);
  });
  it('#2 week 1 is labelled as the coach\'s next class; later weeks are not', async () => {
    await render(<RoadmapStudio {...props} />);
    expect(text()).toContain('WEEK 1 · YOUR NEXT CLASS');
    expect(text()).not.toContain('WEEK 2 · YOUR NEXT CLASS');
  });
});

describe('VIS-08 insights screen', () => {
  const glance = coachingGlance({ batches: ananya.batches, sessions: ananya.sessions, now: NOW, timezone: TZ });
  it('#1 the weekday bars use the coach theme accent', async () => {
    await render(<InsightsScreen glance={glance} accent="#F5C6A2" />);
    const bar = host.querySelector('[aria-label="Monday: 3 classes"] > div') as HTMLElement;
    expect(bar.style.backgroundColor).toMatch(/^rgba?\(245, 198, 162/);
  });
  it('#1 without an accent the bars keep the studio mint', async () => {
    await render(<InsightsScreen glance={glance} />);
    const bar = host.querySelector('[aria-label="Monday: 3 classes"] > div') as HTMLElement;
    expect(bar.style.backgroundColor).toMatch(/^rgba?\(174, 223, 200/);
  });
  it('#5 "Explore possibilities" opens the possibilities when the host provides it, and is absent otherwise', async () => {
    const open = vi.fn();
    await render(<InsightsScreen glance={glance} onExplore={open} />);
    await act(async () => { btn('Explore possibilities')!.click(); });
    expect(open).toHaveBeenCalledTimes(1);
    await render(<InsightsScreen glance={glance} />);
    expect(btn('Explore possibilities')).toBeNull();
  });
});

describe('VIS-09 "Make it yours"', () => {
  const store = (start: Record<string, unknown> | null) => {
    const row = start ? { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: {}, ...start } : null;
    const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => b;
    b.then = (res: (r: unknown) => unknown) => Promise.resolve({ data: row, error: null }).then(res);
    return { from: () => b, rpc: async () => ({ data: null, error: null }) };
  };
  const mount = async (batchNames: string[], start: Record<string, unknown> | null = null) => {
    const batches = batchNames.map((name, i) => ({ id: `b${i}`, name, archived_at: null }));
    await render(<PersonaSettings client={store(start)} userId="u1" base={{ profileName: 'Ananya Rao', batches, role: 'owner' }} names={{ roster: [], profileName: 'Ananya Rao' }} />);
    await tick();
  };
  it('#3 Specialisation follows Subject in the feedback order and is read from the batches, never invented', async () => {
    await mount(['Watercolour 4 PM', 'Jolly Phonics A']);
    const t = text();
    const order = ['Display name', 'Subject', 'Specialisation', 'Coach type'].map(x => t.indexOf(x));
    expect(order.every(i => i >= 0), t).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(host.querySelector('[aria-label^="Specialisation: "]')!.getAttribute('aria-label')).toMatch(/^Specialisation: .+$/);
  });
  it('#3 no specialisation reads Not added (never a guess)', async () => {
    await mount([]);
    expect(host.querySelector('[aria-label^="Specialisation: "]')!.getAttribute('aria-label')).toBe('Specialisation: Not added');
  });
  it('#3 rows for Style, Age group and Teaching mode exist but are never invented: unset reads Not set (neutral)', async () => {
    await mount(['Watercolour 4 PM']);
    for (const l of ['Style', 'Age group', 'Teaching mode']) expect(host.querySelector(`[aria-label="${l}: Not set (neutral)"]`), l).toBeTruthy();
  });
  it('#2 the avatar preview sits beside the title and the display name row shows the name', async () => {
    await mount(['Watercolour 4 PM']);
    const prev = host.querySelector('[aria-label="Avatar preview"]');
    expect(prev, text()).toBeTruthy();
    expect(host.querySelector('[aria-label="Display name: Ananya"]')).toBeTruthy();
    expect(prev!.querySelector('svg')).toBeTruthy();
  });
  it('#4 (FB18) the source pills and the footnote are gone: fewer lines on the screen', async () => {
    await mount(['Watercolour 4 PM'], { display_name: 'Ananya', theme_key: 'peach' });
    expect(host.querySelectorAll('[data-testid="provenance"]').length).toBe(0);
    expect(text()).not.toContain('Your own page and identity are yours to publish.');
    expect(text()).not.toContain('Suggested');
  });
});
