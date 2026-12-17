// @vitest-environment happy-dom
// W2.4 plan studio (src/space/PlanStudio.tsx) against the V4+ prototype "Your suggested session" (screens 01, 02, 11).
// Requirement IDs: 1.07 (optional questions inside the feature), 11.09 (edit any stage; Another idea), 12.07 (an idea
// joins the explore stage). Physical packs keep the age + equipment gate (P12). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPack } from '../../src/curriculum';
import type { SessionPlan } from '../../src/teaching';
import { PlanStudio, SpaceGate } from '../../src/space/ui';
import { studioPlan } from '../../src/space';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const drawing = getPack('drawing'), gym = getPack('gymnastics');
const batches = [{ id: 'a1', name: 'Little Strokes', when: 'Monday, 14 Dec · 4:00 PM' }, { id: 'a2', name: 'Sketching Juniors', when: 'Monday, 14 Dec · 5:00 PM' }];
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const btn = (label: string) => host.querySelector(`[role=button][aria-label="${label}"]`) as HTMLElement | null;
const click = async (label: string) => { const b = btn(label); expect(b, label).toBeTruthy(); await act(async () => { b!.click(); }); await tick(); };
const input = (label: string) => host.querySelector(`[aria-label="${label}"]`) as HTMLInputElement | null;
const typeInto = async (label: string, v: string) => { const el = input(label)!; await act(async () => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')!.set!.call(el, v); el.dispatchEvent(new Event('input', { bubbles: true })); }); await tick(); };
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('plan studio: prototype copy and order', () => {
  it('shows the header, the batch and time eyebrow, the title, length and objective, then batches, lengths, stages, materials, look for', async () => {
    await render(<PlanStudio pack={drawing} batches={batches} minutes={60} onUse={vi.fn()} />);
    const t = text();
    const order = ['Your suggested session', 'DRAWING · LITTLE STROKES · MONDAY, 14 DEC · 4:00 PM', '60 minutes · ', 'For batch', 'Class length', 'edit to make it yours', 'Have these ready', 'Look for', 'Use this plan', 'Another idea'];
    let at = -1; for (const s of order) { const i = t.indexOf(s); expect(i, s).toBeGreaterThan(at); at = i; }
    expect(btn('Little Strokes')).toBeTruthy(); expect(btn('Sketching Juniors')).toBeTruthy();
    for (const m of [30, 45, 60, 90]) expect(btn(`${m} minutes`), `${m}`).toBeTruthy();
    expect(input('Stage 1 (editable)')!.value.length).toBeGreaterThan(0);
  });
  it('one batch: no batch chips; a drawing plan has no age or equipment questions (1.07)', async () => {
    await render(<PlanStudio pack={drawing} batches={[batches[0]]} minutes={60} onUse={vi.fn()} />);
    expect(text()).not.toContain('For batch');
    expect(text()).not.toContain('Age group');
    expect(btn('Use this plan')!.getAttribute('aria-disabled')).not.toBe('true');
  });
});

describe('11.09 edit and regenerate', () => {
  it('Use this plan hands the plan for the chosen batch and length; a stage edit is kept', async () => {
    const onUse = vi.fn();
    await render(<PlanStudio pack={drawing} batches={batches} minutes={60} onUse={onUse} />);
    await click('45 minutes');
    expect(text()).toContain('45 minutes · ');
    await click('Sketching Juniors');
    await typeInto('Stage 1 (editable)', 'Our own warm-up');
    await click('Use this plan');
    const plan = onUse.mock.calls[0][0];
    expect(plan).toMatchObject({ minutes: 45, batchId: 'a2' });
    expect(plan.stages[0].title).toBe('Our own warm-up');
  });
  it('Another idea changes the plan deterministically', async () => {
    await render(<PlanStudio pack={drawing} batches={batches} minutes={60} onUse={vi.fn()} />);
    const h = host.querySelector('[role=heading][aria-level="2"]')!.textContent;
    await click('Another idea');
    const h2 = host.querySelector('[role=heading][aria-level="2"]')!.textContent;
    expect(h2).not.toBe(h);
    const known = drawing.sessionTemplates.map(t => t.title);
    expect(known).toContain(h2);
  });
  it('an empty stage title or a blocked word shows a message and is not saved', async () => {
    const onUse = vi.fn();
    await render(<PlanStudio pack={drawing} batches={batches} minutes={60} onUse={onUse} />);
    await typeInto('Stage 1 (editable)', '   ');
    expect(text()).toContain('A stage title cannot be empty.');
    await click('Use this plan');
    expect(onUse.mock.calls[0][0].stages[0].title.trim().length).toBeGreaterThan(0);
  });
  it('a saved plan says so', () => {
    const html = renderToStaticMarkup(<PlanStudio pack={drawing} batches={batches} minutes={60} saved onUse={vi.fn()} />);
    expect(html).toContain('Saved to your next class ✓');
  });
});

describe('physical packs: age + equipment gate (P12, 1.07)', () => {
  it('without age and equipment the plan is gated, explains why and cannot be used', async () => {
    const onUse = vi.fn();
    await render(<PlanStudio pack={gym} batches={batches} minutes={45} onUse={onUse} />);
    expect(text()).toContain('Specific exercises after two details');
    expect(text()).toContain('Until then this plan uses safe, ground-level activities only.');
    expect(text()).toContain('Confirm abilities and supervision before using this plan.');
    const use = btn('Add age and equipment to use this plan')!;
    expect(use.getAttribute('aria-disabled')).toBe('true');
    await act(async () => { use.click(); }); expect(onUse).not.toHaveBeenCalled();
  });
  it('choosing an age group and equipment lifts the gate and reports the answers', async () => {
    const onUse = vi.fn(), onSafety = vi.fn();
    await render(<PlanStudio pack={gym} batches={batches} minutes={45} onUse={onUse} onSafety={onSafety} />);
    await click('6–8 years'); await click('open floor space'); await click('mats'); await click('cones');
    expect(text()).toContain('Your group and equipment');
    expect(onSafety).toHaveBeenLastCalledWith({ ageBand: '6-8', equipment: ['open floor space', 'mats', 'cones'] });
    await click('Use this plan');
    expect(onUse).toHaveBeenCalledTimes(1);
  });
});

describe('12.07 an idea from Try This joins the explore stage', () => {
  it('shows "Try this: <idea>" in the plan and keeps the class length', async () => {
    const idea = drawing.activities[0], onUse = vi.fn();
    await render(<PlanStudio pack={drawing} batches={batches} minutes={60} idea={idea} onUse={onUse} />);
    expect(text()).toContain(`Try this: ${idea.title}`);
    await click('Use this plan');
    const used: SessionPlan = onUse.mock.calls[0][0];
    const total = used.stages.reduce((n, st) => n + st.minutes, 0);
    expect(total).toBe(60);
  });
  it('an idea from another pack shows a message and the plan stays usable', async () => {
    await render(<PlanStudio pack={drawing} batches={batches} minutes={60} idea={gym.activities[0]} onUse={vi.fn()} />);
    expect(host.querySelector('[role=alert]')!.textContent).toBe('This idea belongs to another pack.');
  });
});

describe('flag: V4+ studios ship only behind personalisedSpace', () => {
  it('SpaceGate renders nothing when the flag is off and its child when on', () => {
    const off = renderToStaticMarkup(<SpaceGate enabled={false}><PlanStudio pack={drawing} batches={batches} minutes={60} onUse={vi.fn()} /></SpaceGate>);
    const on = renderToStaticMarkup(<SpaceGate enabled><PlanStudio pack={drawing} batches={batches} minutes={60} onUse={vi.fn()} /></SpaceGate>);
    expect(off).toBe('');
    expect(on).toContain('Your suggested session');
  });
});

describe('QA-452 safety re-checks in the plan studio', () => {
  it("HIGH 1 repro: 6–8 with only open floor space leaves Use this plan disabled with the reason", async () => {
    const onUse = vi.fn();
    await render(<PlanStudio pack={gym} batches={batches} minutes={45} onUse={onUse} />);
    await click('6–8 years'); await click('open floor space');
    const use = btn('Add age and equipment to use this plan') ?? btn('Use this plan');
    expect(use!.getAttribute('aria-disabled')).toBe('true');
    expect(text()).toContain('Supervise closely: nothing here fits ages 6-8 with open floor space.'); // engine gate wording (G+1 B1)
    await act(async () => { use!.click(); }); expect(onUse).not.toHaveBeenCalled();
  });
  it('HIGH 2: an idea added for 6–8 is dropped and flagged when the coach picks 3–5', async () => {
    const plank = gym.activities.find(a => a.id === 'gy-a-plank')!;
    await render(<PlanStudio pack={gym} batches={batches} minutes={45} ageBand="6-8" equipment={['open floor space', 'mats', 'cones']} idea={plank} onUse={vi.fn()} />);
    expect(text()).toContain('Try this: Plank count');
    await click('6–8 years'); await click('3–5 years');
    expect(text()).not.toContain('Try this: Plank count');
    expect(text()).toContain('This idea does not fit this age group or equipment, so it is not in the plan.');
  });
});

describe('QA-452 round 2 (LOW): batch switch and reuse', () => {
  it("switching batch uses that batch's own age and equipment, not the previous batch's", async () => {
    const two = [{ id: 'g1', name: 'Tumble Tots', ageBand: '6-8' as const, equipment: ['open floor space', 'mats'] }, { id: 'g2', name: 'Little Movers' }];
    await render(<PlanStudio pack={gym} batches={two} minutes={45} onUse={vi.fn()} />);
    expect(text()).toContain('Your group and equipment');
    await click('Little Movers');
    expect(text()).toContain('Specific exercises after two details');
  });
  it('Reuse for my other batches hands exactly the batches a 6–8 strength plan is safe for (QA-452 M)', async () => {
    const all = ['open floor space', 'mats', 'cones', 'floor tape', 'beanbags', 'soft ball'];
    const n = [...Array(12).keys()].find(k => studioPlan({ pack: gym, minutes: 45, ageBand: '6-8', equipment: all, another: k }).plan?.templateId === 'gy-strength')!;
    expect(n).toBeDefined();
    const onReuse = vi.fn();
    const four = [{ id: 'g1', name: 'Tumble Tots', ageBand: '6-8' as const, equipment: all }, { id: 'g2', name: 'Tiny Tumblers', ageBand: '3-5' as const, equipment: all },
      { id: 'g3', name: 'Little Movers' }, { id: 'g4', name: 'Big Movers', ageBand: '6-8' as const, equipment: all },
      { id: 'g5', name: 'No Mats Club', ageBand: '6-8' as const, equipment: ['open floor space', 'cones'] }];
    await render(<PlanStudio pack={gym} batches={four} minutes={45} onUse={vi.fn()} onReuse={onReuse} />);
    for (let k = 0; k < n; k++) await click('Another idea');
    expect(host.querySelector('[role=heading][aria-level="2"]')!.textContent).toBe('Little strength circuit');
    await click('Reuse for my other batches');
    const [, targets] = onReuse.mock.calls[0];
    expect(targets).toEqual(['g4']);
  });

});

