// @vitest-environment happy-dom
// P161 (3.13, 16.11 call sites): "Show fewer like this" hides a discovery card for 30 days (Not now = 7), class work and the
// celebration cannot be hidden, and Today reports today_opened / card_shown / card_opened / card_dismissed to the tracker
// (closed event list; card types and pack only, never text).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { PersonalSpaceTop } from '../../src/today/TodayTop';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }),
  now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 4,
  behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: '2026-12-01T00:00:00.000Z' }, operational: [], page: 'draft', ...over,
});
const mount = async (p: Partial<React.ComponentProps<typeof PersonalSpaceTop>>) => {
  await act(async () => { root.render(<PersonalSpaceTop enabled load={async () => input()} onAction={() => {}} onUrgent={() => {}} {...p} />); });
  await tick();
};
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const tryThisTitle = () => composeFeed(buildContext(input())).sections.find(c => c.type === 'roadmap')!.title;

describe('3.13 Show fewer like this', () => {
  it('shows "Show fewer like this" beside "Not now" on a discovery card and stores mode "fewer" (30 days)', async () => {
    const dismiss = vi.fn(async () => true);
    await mount({ persist: { dismiss } });
    const idea = tryThisTitle();
    expect(el(`Not now: ${idea}`)).not.toBeNull();
    await act(async () => { el(`Show fewer like this: ${idea}`)!.click(); }); await tick();
    expect(dismiss).toHaveBeenCalledTimes(1);
    expect((dismiss.mock.calls as unknown as unknown[][])[0][0]).toBe('roadmap');
    expect((dismiss.mock.calls as unknown as unknown[][])[0][3]).toBe('fewer');
    expect(host.textContent).not.toContain(idea);
  });
  it('"Not now" still stores mode not_now (7 days)', async () => {
    const dismiss = vi.fn(async () => true);
    await mount({ persist: { dismiss } });
    await act(async () => { el(`Not now: ${tryThisTitle()}`)!.click(); }); await tick();
    expect((dismiss.mock.calls as unknown as unknown[][])[0][3]).toBe('not_now');
  });
  it('a failed save keeps the card and says so (fail safe)', async () => {
    await mount({ persist: { dismiss: async () => false } });
    const idea = tryThisTitle();
    await act(async () => { el(`Show fewer like this: ${idea}`)!.click(); }); await tick();
    expect(host.textContent).toContain(idea);
    expect(host.textContent).toContain('Could not save. The card stays for now.');
  });
  it('class work and the celebration have no hide controls', async () => {
    await mount({ load: async () => input({ behaviour: { opened: [], dismissed: [], ideas: [] } }) });
    expect(host.querySelector('[aria-label^="Show fewer like this: Look what"]')).toBeNull();
    expect(host.querySelector('[aria-label^="Show fewer like this: "][aria-label*="Peek"]')).toBeNull();
    expect(el('Got it')).not.toBeNull();
  });
});

describe('16.11 call sites in Today', () => {
  it('reports today_opened once per visit and card_shown once per card type, with the primary pack', async () => {
    const track = vi.fn();
    await mount({ track });
    const events = track.mock.calls.map(c => c[0]);
    expect(events.filter(e => e === 'today_opened')).toHaveLength(1);
    const shown = track.mock.calls.filter(c => c[0] === 'card_shown').map(c => c[1]);
    expect(shown).toContain('nextClass');
    expect(new Set(shown).size).toBe(shown.length);
    expect(track.mock.calls.every(c => c[2] === undefined || typeof c[2] === 'string')).toBe(true);
  });
  it('reports card_opened when a card is tapped and card_dismissed when it is hidden', async () => {
    const track = vi.fn();
    await mount({ track });
    await act(async () => { (host.querySelector('[data-testid="batch-ribbon-open"]') as HTMLElement).click(); });
    expect(track.mock.calls.some(c => c[0] === 'card_opened' && c[1] === 'nextClass')).toBe(true);
    await act(async () => { el(`Not now: ${tryThisTitle()}`)!.click(); }); await tick();
    expect(track.mock.calls.some(c => c[0] === 'card_dismissed' && c[1] === 'roadmap')).toBe(true);
  });
  it('a throwing tracker never breaks Today', async () => {
    await mount({ track: () => { throw new Error('boom'); } });
    expect(host.querySelector('[data-testid="batch-ribbon"]')).not.toBeNull(); // FB18 B: the ribbon replaces the next-class card
  });
  it('a reload in the same visit does not repeat today_opened or card_shown', async () => {
    const track = vi.fn();
    await mount({ track, reloadKey: 1 }); const n = track.mock.calls.length;
    await mount({ track, reloadKey: 2 });
    expect(track.mock.calls.length).toBe(n);
  });
});
