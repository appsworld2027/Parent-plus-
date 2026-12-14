// @vitest-environment happy-dom
// W2.4 Try This screen (src/space/TryThisScreen.tsx) against the V4+ prototype "Try this out" (screen 09).
// Requirement 12.07 (Add to my next class) plus the saved / tried / useful / not relevant marks (12.03–12.05 engine) and the
// physical safety gate. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getPack } from '../../src/curriculum';
import { studioIdea } from '../../src/space';
import { TryThisScreen } from '../../src/space/ui';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const drawing = getPack('drawing'), gym = getPack('gymnastics');
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 5; i++) await act(async () => { await Promise.resolve(); }); };
const text = () => host.textContent ?? '';
const btn = (label: string) => host.querySelector(`[role=button][aria-label="${label}"]`) as HTMLElement | null;
const click = async (label: string) => { const b = btn(label); expect(b, label).toBeTruthy(); await act(async () => { b!.click(); }); await tick(); };
const title = () => host.querySelector('[role=heading][aria-level="2"]')?.textContent;
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const base = { coachId: 'coach-a', date: '2026-12-14', history: [] };

describe('Try this out: prototype copy and order', () => {
  it('shows the header, time chips, subject and minutes, title, objective, preparation, easier, harder, actions', async () => {
    const idea = studioIdea({ pack: drawing, ...base })!;
    await render(<TryThisScreen pack={drawing} {...base} onMark={vi.fn()} onAddToNextClass={vi.fn()} />);
    const t = text();
    const order = ['Try this out', 'Time you have', `Drawing · ${idea.minutes} minutes`, idea.title, 'Objective', idea.objective, 'Preparation', 'Easier', idea.easier, 'Harder', idea.harder, 'Save idea', 'Add to my next class'];
    let at = -1; for (const s of order) { const i = t.indexOf(s); expect(i, s).toBeGreaterThan(at); at = i; }
    for (const m of [5, 10, 20, 30]) expect(btn(`Up to ${m} minutes`), `${m}`).toBeTruthy();
    for (const m of ['Useful', 'Tried it', 'Not relevant', 'Show me fewer ideas like this']) expect(btn(m), m).toBeTruthy();
    expect(title()).toBe(idea.title);
  });
});

describe('marks and 12.07 Add to my next class', () => {
  it('Save idea marks it saved and says so; Useful and Tried it report their state', async () => {
    const onMark = vi.fn();
    const idea = studioIdea({ pack: drawing, ...base })!;
    await render(<TryThisScreen pack={drawing} {...base} onMark={onMark} onAddToNextClass={vi.fn()} />);
    await click('Save idea');
    expect(onMark).toHaveBeenLastCalledWith(idea.id, 'saved');
    expect(btn('Saved to your ideas ✓')).toBeTruthy();
    expect(title()).toBe(idea.title); // saving keeps the idea on screen (regression: the repeat rule used to swap it)
    await click('Useful'); expect(onMark).toHaveBeenLastCalledWith(idea.id, 'useful');
    await click('Tried it'); expect(onMark).toHaveBeenLastCalledWith(idea.id, 'tried');
    expect(btn('Saved to your ideas ✓')).toBeTruthy(); // saved is remembered after trying it
  });
  it('Add to my next class hands the idea to the plan', async () => {
    const onAdd = vi.fn();
    const idea = studioIdea({ pack: drawing, ...base })!;
    await render(<TryThisScreen pack={drawing} {...base} onMark={vi.fn()} onAddToNextClass={onAdd} />);
    await click('Add to my next class');
    expect(onAdd).toHaveBeenCalledWith(idea);
  });
  it('Not relevant hides the idea and shows another', async () => {
    const onMark = vi.fn();
    await render(<TryThisScreen pack={drawing} {...base} onMark={onMark} onAddToNextClass={vi.fn()} />);
    const first = title();
    await click('Not relevant');
    expect(onMark.mock.calls[0][1]).toBe('not_relevant');
    expect(title()).not.toBe(first);
  });
  it('a time choice shows only ideas that fit', async () => {
    await render(<TryThisScreen pack={drawing} {...base} onMark={vi.fn()} onAddToNextClass={vi.fn()} />);
    await click('Up to 5 minutes');
    const shown = drawing.activities.find(a => a.title === title())!;
    expect(shown.minutes).toBeLessThanOrEqual(5);
  });
});

describe('empty state and safety', () => {
  it('no idea left: says so and offers a reset', async () => {
    const all = drawing.activities.map(a => ({ id: a.id, state: 'not_relevant' as const, date: '2026-12-01' }));
    const onReset = vi.fn();
    await render(<TryThisScreen pack={drawing} {...base} history={all} onMark={vi.fn()} onAddToNextClass={vi.fn()} onReset={onReset} />);
    expect(text()).toContain('No ideas match.');
    expect(text()).toContain('Choose more time or reset your choices to see ideas again.');
    await click('Reset discovery preferences');
    expect(onReset).toHaveBeenCalled();
    expect(title()).toBeTruthy();
  });
  it('a physical pack says the idea is coach-supervised and offers nothing beyond the ground-level gate', async () => {
    await render(<TryThisScreen pack={gym} {...base} onMark={vi.fn()} onAddToNextClass={vi.fn()} />);
    expect(text()).toContain('Coach-supervised. Adapt for age and ability.');
    const shown = gym.activities.find(a => a.title === title())!;
    expect(shown.equipment.every(e => ['open floor space', 'mats'].includes(e))).toBe(true);
  });
});
