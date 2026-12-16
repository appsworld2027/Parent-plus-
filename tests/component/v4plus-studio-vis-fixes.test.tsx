// @vitest-environment happy-dom
// G+1 visual comparison fixes (docs/product/coach-v4plus/G1-VISUAL-COMPARISON.md, P145 #502), lane L2:
// VIS-06 (3.05): the Today "Try this" card opens the same idea in the Try This studio.
// VIS-07 (13.x / 5.x): a holiday date in the roadmap is struck through and skipped, never listed as a normal class.
// Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { getPack } from '../../src/curriculum';
import { studioIdea } from '../../src/space';
import { RoadmapStudio, TryThisScreen } from '../../src/space/ui';
import { SpaceFlagProvider, StudioHost, studioRouteFor, type StudioData, type StudioDeps } from '../../src/space/mount';
import { buildRoadmap, type MonthRoadmap } from '../../src/teaching';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const drawing = getPack('drawing'), gym = getPack('gymnastics');
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const text = () => host.textContent ?? '';
const btn = (label: string) => host.querySelector(`[role=button][aria-label="${label}"]`) as HTMLElement | null;
const click = async (label: string) => { const b = btn(label); expect(b, label).toBeTruthy(); await act(async () => { b!.click(); }); await tick(); };
const title = () => host.querySelector('[role=heading][aria-level="2"]')?.textContent;
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

const base = { coachId: 'coach-a', date: '2026-12-14', history: [] };
// An idea the screen would NOT pick by itself, so the test shows the card's idea wins.
const own = studioIdea({ pack: drawing, ...base })!;
const cardIdea = drawing.activities.find(a => a.id !== own.id)!;

describe('VIS-06 (3.05): the Try this card opens its own idea', () => {
  it('shows the card idea, not the screen\'s own pick', async () => {
    await render(<TryThisScreen pack={drawing} {...base} ideaId={cardIdea.id} onMark={vi.fn()} onAddToNextClass={vi.fn()} />);
    expect(title()).toBe(cardIdea.title);
    expect(text()).toContain(`Drawing · ${cardIdea.minutes} minutes`);
  });
  it('saving the card idea keeps it on screen; "Show me fewer" moves on to another idea', async () => {
    const onMark = vi.fn();
    await render(<TryThisScreen pack={drawing} {...base} ideaId={cardIdea.id} onMark={onMark} onAddToNextClass={vi.fn()} />);
    await click('Save idea');
    expect(title()).toBe(cardIdea.title);
    await click('Show me fewer ideas like this');
    expect(onMark).toHaveBeenLastCalledWith(cardIdea.id, 'not_relevant');
    expect(title()).not.toBe(cardIdea.title);
  });
  it('a shorter time than the card idea falls back to an idea that fits the time', async () => {
    const long = drawing.activities.find(a => a.minutes > 5)!;
    await render(<TryThisScreen pack={drawing} {...base} ideaId={long.id} onMark={vi.fn()} onAddToNextClass={vi.fn()} />);
    expect(title()).toBe(long.title);
    await click('Up to 5 minutes');
    expect(title()).not.toBe(long.title);
  });
  it('an unknown id falls back to the screen\'s own pick (never an empty screen)', async () => {
    await render(<TryThisScreen pack={drawing} {...base} ideaId="no-such-idea" onMark={vi.fn()} onAddToNextClass={vi.fn()} />);
    expect(title()).toBe(own.title);
  });
  it('physical pack: a card idea that does not pass the age and equipment gate is never shown', async () => {
    const gated = gym.activities.find(a => !studioIdea({ pack: { ...gym, activities: [a] }, ...base }))!;
    expect(gated, 'a gymnastics idea outside the pre-kit gate').toBeTruthy();
    await render(<TryThisScreen pack={gym} {...base} ideaId={gated.id} onMark={vi.fn()} onAddToNextClass={vi.fn()} />);
    expect(title()).not.toBe(gated.title);
  });
  it('studioRouteFor carries the card idea id into the studio route', () => {
    expect(studioRouteFor({ type: 'open:tryThis', activityId: 'x' })).toEqual({ kind: 'tryThis', ideaId: 'x' });
  });
});

const data = (): StudioData => ({ coachId: 'coach-ananya', pack: drawing, batches: ananya.batches, sessions: ananya.sessions, history: [], now: NOW, timezone: TZ });
const deps = (over: Partial<StudioDeps> = {}): StudioDeps => ({
  load: vi.fn(async () => data()), savePlan: vi.fn(async () => ({ ok: true })), markIdea: vi.fn(async () => ({ ok: true })), approveRoadmap: vi.fn(async () => ({ ok: true })), ...over,
});
const flagOn = {
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => b;
    b.then = (res: (r: unknown) => unknown) => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: { space: true } }, error: null }).then(res); return b; },
  rpc: async () => ({ data: null, error: null }),
};
const mount = (route: Parameters<typeof StudioHost>[0]['route'], d: StudioDeps) =>
  render(<SpaceFlagProvider client={flagOn} userId="coach-ananya-fictional"><StudioHost route={route} deps={d} onBack={vi.fn()} /></SpaceFlagProvider>);

describe('VIS-06 through the mount: Today card → Try this studio', () => {
  it('the route from the card opens that card\'s idea', async () => {
    await mount(studioRouteFor({ type: 'open:tryThis', activityId: cardIdea.id })!, deps());
    expect(title()).toBe(cardIdea.title);
  });
});

const XMAS = 'Friday, 25 Dec · 16:00';
describe('VIS-07: holidays in the roadmap are struck through and skipped', () => {
  const roadmap = (): MonthRoadmap => buildRoadmap({ pack: drawing, batchId: 'a1', sessions: ananya.sessions.filter(s => s.batch_id === 'a1'), now: NOW, timezone: TZ });
  const rows = (r: MonthRoadmap) => r.weeks.flatMap(w => w.sessions);
  it('fixture check: the month has a class on Friday 25 Dec (Christmas Day)', () => {
    expect(rows(roadmap()).some(x => x.date === '2026-12-25')).toBe(true);
  });
  it('a national holiday shows struck through with "(Christmas Day, skipped)" and no plan button; the count leaves it out', async () => {
    const r = roadmap();
    await render(<RoadmapStudio pack={drawing} roadmap={r} batchName="Little Strokes 4 PM" onOpenPlan={vi.fn()} onApprove={vi.fn()} />);
    expect(text()).toContain('(Christmas Day, skipped)');
    expect(btn(`Open session plan for ${XMAS}`)).toBeNull();
    const struck = [...host.querySelectorAll('*')].find(e => e.textContent === XMAS && /line-through/.test(e.getAttribute('style') ?? ''));
    expect(struck, 'the holiday date is struck through').toBeTruthy();
    expect(text()).toContain(`${rows(r).length - 1} suggested sessions`);
  });
  it('an academy holiday the coach marked is skipped the same way', async () => {
    const r = roadmap(); const day = rows(r).find(x => x.date !== '2026-12-25')!;
    await render(<RoadmapStudio pack={drawing} roadmap={r} batchName="Little Strokes 4 PM" holidays={[{ on_date: day.date, name: 'Annual day' }]} onOpenPlan={vi.fn()} onApprove={vi.fn()} />);
    expect(text()).toContain('(Annual day, skipped)');
    expect(btn(`Open session plan for ${day.label}`)).toBeNull();
  });
  it('approving leaves the holiday classes out of the roadmap that is approved', async () => {
    const onApprove = vi.fn();
    await render(<RoadmapStudio pack={drawing} roadmap={roadmap()} batchName="Little Strokes 4 PM" onOpenPlan={vi.fn()} onApprove={onApprove} />);
    await click('Approve my roadmap');
    const approved = onApprove.mock.calls[0][0] as MonthRoadmap;
    expect(rows(approved).some(x => x.date === '2026-12-25')).toBe(false);
    expect(rows(approved).length).toBe(rows(roadmap()).length - 1);
  });
  it('through the mount: the roadmap from the Today teaser skips Christmas Day', async () => {
    await mount({ kind: 'roadmap', batchId: 'a1' }, deps());
    expect(text()).toContain('Your next four weeks');
    expect(text()).toContain('(Christmas Day, skipped)');
    expect(btn(`Open session plan for ${XMAS}`)).toBeNull();
  });
  it('through the mount: the coach\'s own holidays from the load are skipped too', async () => {
    const day = ananya.sessions.find(s => s.batch_id === 'a1' && s.starts_at.startsWith('2026-12-16'))!;
    await mount({ kind: 'roadmap', batchId: 'a1' }, deps({ load: vi.fn(async () => ({ ...data(), holidays: [{ on_date: '2026-12-16', name: 'Annual day' }] })) }));
    expect(day, 'fixture: a class on Wednesday 16 Dec').toBeTruthy();
    expect(text()).toContain('(Annual day, skipped)');
  });
});
