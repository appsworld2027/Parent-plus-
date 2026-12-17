// @vitest-environment happy-dom
// W2.4 roadmap studio (src/space/RoadmapStudio.tsx) against the V4+ prototype "Your next four weeks".
// Requirement IDs: 13.05 (tap a session → its plan; a removed template never crashes), 13.07 (edit, reorder, replace
// themes), 13.08 (approve), 13.10 (what parents see: approved themes only). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPack, type ExpertisePack } from '../../src/curriculum';
import { buildRoadmap } from '../../src/teaching';
import { RoadmapStudio } from '../../src/space/ui';
import { NOW, TZ, weekly } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const drawing = getPack('drawing');
const roadmap = buildRoadmap({ pack: drawing, batchId: 'a1', sessions: weekly('a1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ });
const themes = roadmap.weeks.map(w => w.theme);
const first = roadmap.weeks[0].sessions[0];
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const btn = (label: string) => host.querySelector(`[role=button][aria-label="${label}"]`) as HTMLElement | null;
const click = async (label: string) => { const b = btn(label); expect(b, label).toBeTruthy(); await act(async () => { b!.click(); }); await tick(); };
const input = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLInputElement;
const typeInto = async (label: string, v: string) => { const el = input(label); await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const props = { pack: drawing, roadmap, batchName: 'Little Strokes', onApprove: vi.fn(), onOpenPlan: vi.fn() };

describe('roadmap studio: prototype copy and order', () => {
  it('shows the header, the month banner with the session count, four week cards with real dates, the honesty line and Approve', async () => {
    await render(<RoadmapStudio {...props} />);
    const t = text();
    // VIS-07: the fixture month has a class on Friday 25 Dec (Christmas Day), which is skipped and not counted.
    const n = roadmap.weeks.reduce((k, w) => k + w.sessions.filter(x => x.date !== '2026-12-25').length, 0);
    const order = ['Your next four weeks', roadmap.title, `${n} suggested sessions for Drawing · Little Strokes`, 'WEEK 1', first.label, 'WEEK 4', 'A proposed drawing roadmap, not an assessment of student abilities.', 'Approve my roadmap'];
    let at = -1; for (const s of order) { const i = t.indexOf(s); expect(i, s).toBeGreaterThan(at); at = i; }
    expect(input('Week 1 theme').value).toBe(themes[0]);
    expect(btn('Move week 1 up')).toBeTruthy(); expect(btn('Move week 4 down')).toBeTruthy();
    expect(text()).not.toContain('What parents will see');
  });
  it('a week with no classes says so', async () => {
    const empty = { ...roadmap, weeks: roadmap.weeks.map((w, i) => i === 3 ? { ...w, sessions: [] } : w) };
    await render(<RoadmapStudio {...props} roadmap={empty} />);
    expect(text()).toContain('No class this week');
  });
});

describe('13.05 a session opens its plan', () => {
  it('Open session plan for <session> hands that session plan over', async () => {
    const onOpenPlan = vi.fn();
    await render(<RoadmapStudio {...props} onOpenPlan={onOpenPlan} />);
    await click(`Open session plan for ${first.label}`);
    expect(onOpenPlan.mock.calls[0][0]).toMatchObject({ sessionId: first.sessionId, batchId: 'a1', templateId: first.templateId });
  });
  it('a template removed by a newer curriculum shows a message instead of crashing', async () => {
    const onOpenPlan = vi.fn();
    const smaller: ExpertisePack = { ...drawing, version: drawing.version + 1, sessionTemplates: drawing.sessionTemplates.filter(t => t.id !== first.templateId) };
    await render(<RoadmapStudio {...props} pack={smaller} onOpenPlan={onOpenPlan} />);
    await click(`Open session plan for ${first.label}`);
    expect(onOpenPlan).not.toHaveBeenCalled();
    expect(host.querySelector('[role=alert]')!.textContent).toBe('This class plan is no longer in your curriculum. Choose the suggested theme for this week or another theme, then open it again.');
    // Shown next to the tapped row, not at the bottom of the page.
    expect(btn(`Open session plan for ${first.label}`)!.parentElement!.querySelector('[role=alert]')).toBeTruthy();
  });
});

describe('13.07 edit, reorder and replace themes', () => {
  it('moving week 1 down swaps it with week 2', async () => {
    await render(<RoadmapStudio {...props} />);
    await click('Move week 1 down');
    expect(input('Week 1 theme').value).toBe(themes[1]);
    expect(input('Week 2 theme').value).toBe(themes[0]);
    expect(btn('Move week 1 up')!.getAttribute('aria-disabled')).toBe('true');
  });
  it('renaming a theme is approved as typed; an empty theme shows an error and blocks approval', async () => {
    const onApprove = vi.fn();
    await render(<RoadmapStudio {...props} onApprove={onApprove} />);
    await typeInto('Week 1 theme', '');
    expect(text()).toContain('A theme cannot be empty.');
    expect(btn('Approve my roadmap')!.getAttribute('aria-disabled')).toBe('true');
    await typeInto('Week 1 theme', 'Colours of the sky');
    expect(btn('Use the suggested theme for week 1')).toBeTruthy();
    await click('Approve my roadmap');
    expect(onApprove.mock.calls[0][0].weeks[0].theme).toBe('Colours of the sky');
  });
  it('a sales or contact word in a theme is refused with the reason', async () => {
    await render(<RoadmapStudio {...props} />);
    await typeInto('Week 2 theme', 'Limited seats, hurry');
    expect(text()).toMatch(/This theme (uses sales language|claims something we cannot know)/);
  });
  it('Use the suggested theme puts back the curriculum theme for that week (replace)', async () => {
    await render(<RoadmapStudio {...props} />);
    await typeInto('Week 1 theme', 'My own theme');
    await click('Use the suggested theme for week 1');
    expect(input('Week 1 theme').value).toBe(themes[0]);
    expect(btn('Use the suggested theme for week 1')).toBeNull();
  });
});

describe('13.08 approve and 13.10 what parents see', () => {
  it('approved themes: says approved and shows the parent summary with approved themes only', async () => {
    await render(<RoadmapStudio {...props} approvedThemes={themes} />);
    expect(btn('Roadmap approved ✓ (teaching path)')).toBeTruthy();
    expect(text()).toContain('What parents will see (in the app)');
    expect(text()).toContain(`This month we explore: ${themes.join(', ')}.`);
  });
  it('after an edit: warns that parents still see the approved themes, and the summary does not change until approved again', async () => {
    await render(<RoadmapStudio {...props} approvedThemes={themes} />);
    await typeInto('Week 1 theme', 'Unapproved theme');
    expect(text()).toContain('Changed since you approved it');
    expect(text()).toContain('Parents still see the approved themes below until you approve again.');
    expect(text()).not.toContain('This month we explore: Unapproved theme');
    expect(btn('Approve my roadmap')).toBeTruthy();
  });
  it('an approval error from the host is shown', async () => {
    await render(<RoadmapStudio {...props} error="Could not share with parents yet." />);
    expect(host.querySelector('[role=alert]')!.textContent).toBe('Could not share with parents yet.');
  });
});

describe('QA-452 round 2: a gymnastics roadmap never opens an unsafe plan', () => {
  it('a 3–5 group does not get the 6+ strength circuit from a roadmap row; the reason is shown', async () => {
    const gym = getPack('gymnastics');
    // After #458 (W5 gymnastics v2) a 3–5 month never schedules the 6+ circuit, so the roadmap is built for 6–8 and opened
    // for a 3–5 group (the group's age changed after the roadmap was made): the row must still be greyed and refused.
    const gr = buildRoadmap({ pack: gym, batchId: 'g1', sessions: weekly('g1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ, ageBand: '6-8' });
    const row = gr.weeks.flatMap(w => w.sessions).find(r => r.templateId === 'gy-strength')!;
    const onOpenPlan = vi.fn();
    await render(<RoadmapStudio pack={gym} roadmap={gr} batchName="Tumble Tots" ageBand="3-5" equipment={['open floor space', 'mats']} onApprove={vi.fn()} onOpenPlan={onOpenPlan} />);
    // Greyed before any tap, with the reason right under that row (QA-452 LOW), and it cannot be opened.
    const b = btn(`Open session plan for ${row.label}`)!;
    expect(b.getAttribute('aria-disabled')).toBe('true');
    expect(b.parentElement!.textContent).toContain('Not for this group’s age or equipment yet');
    const reason = document.getElementById(b.getAttribute('aria-describedby') ?? '');
    expect(reason?.textContent).toContain('Not for this group’s age or equipment yet'); // the reason is linked to the button
    await act(async () => { b.click(); }); await tick();
    expect(onOpenPlan).not.toHaveBeenCalled();
    // A safe row in the same roadmap still opens.
    const safe = gr.weeks.flatMap(w => w.sessions).find(r => r.templateId === 'gy-body-awareness')!;
    await click(`Open session plan for ${safe.label}`);
    expect(onOpenPlan).toHaveBeenCalledTimes(1);
  });
});

describe('13.06 / P144 mount: no roadmap for the age group, and a host-blocked Approve', () => {
  it('an empty month for an age group with no roadmap says so and cannot be approved', async () => {
    const gym = getPack('gymnastics');
    const none = buildRoadmap({ pack: gym, batchId: 'g1', sessions: weekly('g1', [1, 3, 5], '16:00'), now: NOW, timezone: TZ, ageBand: '13+' });
    await render(<RoadmapStudio pack={gym} roadmap={none} batchName="Teen Flyers" onApprove={vi.fn()} onOpenPlan={vi.fn()} />);
    expect(text()).toContain('There is no roadmap for this age group yet.');
    expect(text()).not.toContain('WEEK 1');
    expect(btn('Approve my roadmap')!.getAttribute('aria-disabled')).toBe('true');
  });
  it('approveDisabled with a reason: Approve is disabled, the reason is shown and linked to the button', async () => {
    const onApprove = vi.fn();
    await render(<RoadmapStudio {...props} onApprove={onApprove} approveDisabled approveDisabledReason="Some classes do not fit this group yet." />);
    const b = btn('Approve my roadmap')!;
    expect(b.getAttribute('aria-disabled')).toBe('true');
    expect(document.getElementById(b.getAttribute('aria-describedby') ?? '')?.textContent).toBe('Some classes do not fit this group yet.');
    await act(async () => { b.click(); }); expect(onApprove).not.toHaveBeenCalled();
  });
});

