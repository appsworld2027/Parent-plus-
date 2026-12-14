// @vitest-environment happy-dom
// W2.3 mount (requirements 3.14, 2.01, 2.04): the personalised Today renders above the V4 Today only behind the
// personalisedSpace flag. Flag off → nothing is loaded or drawn (V4 unchanged). A failed load also draws nothing (fail closed).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { PersonalSpaceTop, personalArt } from '../../src/today/TodayTop';
import { ananya, NOW, TZ } from '../v4plus/fixtures';
import { renderToStaticMarkup } from 'react-dom/server';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches, overrides: { avatar: { style: 'female', prop: 'brush' } } }),
  now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 4,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft', ...over,
});
const mount = async (p: Partial<React.ComponentProps<typeof PersonalSpaceTop>>) => {
  await act(async () => { root.render(<PersonalSpaceTop enabled load={async () => input()} onAction={() => {}} onUrgent={() => {}} {...p} />); });
  await tick();
};
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('PersonalSpaceTop (W2.3)', () => {
  it('flag off: renders nothing and loads nothing (V4 Today unchanged)', async () => {
    const load = vi.fn(async () => input());
    await mount({ enabled: false, load });
    expect(host.innerHTML).toBe('');
    expect(load).not.toHaveBeenCalled();
  });
  it('flag on: the personal hero with the coach\'s chosen avatar, then the cards', async () => {
    await mount({});
    expect(host.textContent).toContain('Hi Ananya. Your classes are ready.');
    expect(el('Illustrated coach avatar with a brush (original illustration, not a likeness)')).not.toBeNull();
    expect(host.textContent).toContain('Your next class');
  });
  it('a failed load draws nothing; the V4 Today below still works', async () => {
    await mount({ load: async () => { throw new Error('offline'); } });
    expect(host.innerHTML).toBe('');
  });
  it('"Not now" hides Try This for this visit and reports the dismissal', async () => {
    const dismissed: string[] = [];
    await mount({ onDismissed: (t: string) => dismissed.push(t) });
    const idea = composeFeed(buildContext(input())).sections.find(c => c.type === 'tryThis')!.title;
    expect(host.textContent).toContain(idea);
    await act(async () => { el(`Not now: ${idea}`)!.click(); }); await tick();
    expect(dismissed).toEqual(['tryThis']);
    expect(host.textContent).not.toContain(`TRY THIS TODAY`);
    expect(host.textContent).not.toContain(idea);
  });
  it('urgent items and card taps are passed to the app', async () => {
    const urgent: string[] = [], actions: string[] = [];
    await mount({ load: async () => input({ operational: [{ kind: 'attendance_unmarked', count: 1 }] }), onUrgent: k => urgent.push(k), onAction: a => actions.push(a.type) });
    await act(async () => { el('Mark attendance for 1 class')!.click(); el('Peek at your plan')!.click(); });
    expect(urgent).toEqual(['attendance_unmarked']);
    expect(actions).toEqual(['open:plan']);
  });
});

describe('personalArt (2.03, 2.06)', () => {
  const p = derivePersona({ profileName: ananya.name, batches: ananya.batches });
  it('hero key → the avatar with the persona prop; other keys → the pack activity illustration', () => {
    const art = personalArt(p, '#F5C6A2');
    // Built with createElement (no JSX fragment inside expect) so the contract-lock assertion scanner can parse it.
    const drawn = (key: string, size: number) => renderToStaticMarkup(React.createElement(React.Fragment, null, art(key, size)));
    expect(drawn('drawing/hero', 100)).toContain('Illustrated coach avatar with a brush');
    expect(drawn('phonetics/activity', 60)).toContain('Illustrated teaching activity with a letter card');
    expect(drawn('chess/activity', 60)).toContain('Illustrated teaching activity with a star');
  });
});
