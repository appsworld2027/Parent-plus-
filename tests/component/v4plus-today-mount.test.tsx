// @vitest-environment happy-dom
// W2.3 mount (requirements 3.14, 2.01, 2.04): the personalised Today renders above the V4 Today only behind the
// personalisedSpace flag. Flag off → nothing is loaded or drawn (V4 unchanged). A failed load shows one error card (QA M2).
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
    expect(host.querySelector('[data-testid="batch-ribbon"]')).not.toBeNull(); // FB18 B: the ribbon replaces the next-class card
  });
  it('a failed load shows one error card with "Try again" (QA M2: never silence); the V4 Today below still works', async () => {
    await mount({ load: async () => { throw new Error('offline'); } });
    expect(host.textContent).toBe('Your personal Today could not load. Your classes below still work.Try again');
  });
  it('"Not now" hides Try This for this visit and reports the dismissal', async () => {
    const dismissed: string[] = [];
    await mount({ onDismissed: (t: string) => dismissed.push(t) });
    const idea = composeFeed(buildContext(input())).sections.find(c => c.type === 'roadmap')!.title;
    expect(host.textContent).toContain(idea);
    await act(async () => { el(`Not now: ${idea}`)!.click(); }); await tick();
    expect(dismissed).toEqual(['roadmap']);
    expect(host.textContent).not.toContain(`TRY THIS TODAY`);
    expect(host.textContent).not.toContain(idea);
  });
  it('urgent items and card taps are passed to the app', async () => {
    const urgent: string[] = [], actions: string[] = [];
    await mount({ load: async () => input({ operational: [{ kind: 'attendance_unmarked', count: 1 }] }), onUrgent: k => urgent.push(k), onAction: a => actions.push(a.type) });
    await act(async () => { el('Mark attendance for 1 class')!.click(); (host.querySelector('[data-testid="batch-ribbon-open"]') as HTMLElement).click(); });
    expect(urgent).toEqual(['attendance_unmarked']);
    expect(actions).toEqual(['open:batch']); // the ribbon Open shows that batch's details
  });
});

describe('M1: choices persist across visits (injected store; L3 service)', () => {
  it('marks the visit seen once after a successful load, never on a failed load', async () => {
    const seen = vi.fn(async () => {});
    await mount({ persist: { seen } });
    expect(seen).toHaveBeenCalledTimes(1);
    expect((seen.mock.calls[0] as unknown[])[0]).toBe(NOW);
    const again = vi.fn(async () => {});
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await mount({ load: async () => { throw new Error('x'); }, persist: { seen: again } });
    expect(again).not.toHaveBeenCalled();
  });
  it('"Got it" stores the celebration; "Not now" stores the dismissal; both hide the card', async () => {
    const celebrated = vi.fn(async () => true), dismissed = vi.fn(async () => true);
    await mount({ persist: { celebrated, dismiss: dismissed } });
    await act(async () => { el('Got it')!.click(); }); await tick();
    expect(celebrated).toHaveBeenCalledWith(NOW);
    expect(host.textContent).not.toContain('FIRST BATCH CREATED');
    const idea = composeFeed(buildContext(input())).sections.find(c => c.type === 'roadmap')!.title;
    await act(async () => { el(`Not now: ${idea}`)!.click(); }); await tick();
    expect(dismissed).toHaveBeenCalledWith('roadmap', NOW, expect.objectContaining({ dismissed: [] }), 'not_now');
    expect(host.textContent).not.toContain(idea);
  });
  it('a failed save keeps the card and says so (fail safe)', async () => {
    await mount({ persist: { dismiss: async () => false } });
    const idea = composeFeed(buildContext(input())).sections.find(c => c.type === 'roadmap')!.title;
    await act(async () => { el(`Not now: ${idea}`)!.click(); }); await tick();
    expect(host.textContent).toContain(idea);
    expect(host.textContent).toContain('Could not save. The card stays for now.');
  });
});

describe('"Make it yours" (W2.5 entry on Today)', () => {
  it('a labelled 44 px entry opens the persona settings in place; Back returns to Today and reloads it', async () => {
    const load = vi.fn(async () => input());
    await mount({ load, settings: (onBack: () => void) => <button aria-label="Fake settings back" onClick={onBack}>settings open</button> });
    const entry = el('Personalize')!;
    expect(entry.getAttribute('style')).toContain('min-height: 48px'); // FB18 B: a little bigger
    await act(async () => { entry.click(); }); await tick();
    expect(host.textContent).toContain('settings open');
    expect(host.querySelector('[data-testid="batch-ribbon"]')).toBeNull();
    await act(async () => { el('Fake settings back')!.click(); }); await tick();
    expect(host.querySelector('[data-testid="batch-ribbon"]')).not.toBeNull(); // FB18 B: the ribbon replaces the next-class card
    expect(load).toHaveBeenCalledTimes(2);
  });
  it('no settings available → no entry (never a dead button)', async () => {
    await mount({});
    expect(el('Personalize')).toBeNull(); expect(el('Edit your profile')).toBeNull();
  });
});

describe('QA round 2 (#454): one visit, one lifecycle; the celebration is shown once', () => {
  const returning = (lastSeenAt: string) => input({ behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: '2026-12-01T00:00:00.000Z', lastSeenAt } });
  it('"Welcome back" stays for the whole visit when Today reloads (e.g. voice drafts arrive late); seen is recorded once', async () => {
    let calls = 0;
    const load = vi.fn(async () => (calls++ === 0 ? returning('2026-11-24T10:00:00.000Z') : returning(NOW.toISOString())));
    const seen = vi.fn(async () => {});
    await act(async () => { root.render(<PersonalSpaceTop enabled load={load} onAction={() => {}} onUrgent={() => {}} persist={{ seen }} reloadKey="a" />); }); await tick();
    expect(host.textContent).toContain('Welcome back, Ananya.');
    await act(async () => { root.render(<PersonalSpaceTop enabled load={load} onAction={() => {}} onUrgent={() => {}} persist={{ seen }} reloadKey="b" />); }); await tick();
    expect(load).toHaveBeenCalledTimes(2);
    expect(host.textContent).toContain('Welcome back, Ananya.');
    expect(seen).toHaveBeenCalledTimes(1);
  });
  it('the celebration is stored as shown the first time it appears (no tap needed), once per visit', async () => {
    const celebrated = vi.fn(async () => true);
    const load = vi.fn(async () => input());
    await act(async () => { root.render(<PersonalSpaceTop enabled load={load} onAction={() => {}} onUrgent={() => {}} persist={{ celebrated }} reloadKey="a" />); }); await tick();
    expect(host.textContent).toContain('FIRST BATCH CREATED');
    expect(celebrated).toHaveBeenCalledTimes(1);
    await act(async () => { root.render(<PersonalSpaceTop enabled load={load} onAction={() => {}} onUrgent={() => {}} persist={{ celebrated }} reloadKey="b" />); }); await tick();
    expect(celebrated).toHaveBeenCalledTimes(1);
  });
});

describe('QA #454 r2: the celebration stays for the visit; a read that never resolves times out', () => {
  it('the first-batch celebration stays when Today reloads mid-visit (it was stored as shown); "Got it" still hides it', async () => {
    let calls = 0;
    const load = vi.fn(async () => (calls++ === 0 ? input() : input({ behaviour: { opened: [], dismissed: [], ideas: [], celebratedAt: NOW.toISOString() } })));
    const celebrated = vi.fn(async () => true);
    await act(async () => { root.render(<PersonalSpaceTop enabled load={load} onAction={() => {}} onUrgent={() => {}} persist={{ celebrated }} reloadKey="a" />); }); await tick();
    expect(host.textContent).toContain('FIRST BATCH CREATED');
    await act(async () => { root.render(<PersonalSpaceTop enabled load={load} onAction={() => {}} onUrgent={() => {}} persist={{ celebrated }} reloadKey="b" />); }); await tick();
    expect(load).toHaveBeenCalledTimes(2);
    expect(host.textContent).toContain('FIRST BATCH CREATED');
    await act(async () => { el('Got it')!.click(); }); await tick();
    expect(host.textContent).not.toContain('FIRST BATCH CREATED');
    await act(async () => { root.render(<PersonalSpaceTop enabled load={load} onAction={() => {}} onUrgent={() => {}} persist={{ celebrated }} reloadKey="c" />); }); await tick();
    expect(host.textContent).not.toContain('FIRST BATCH CREATED');
  });
  it('a load that never resolves shows the error card with "Try again" after the timeout', async () => {
    vi.useFakeTimers();
    try {
      await act(async () => { root.render(<PersonalSpaceTop enabled load={() => new Promise(() => {})} onAction={() => {}} onUrgent={() => {}} loadTimeoutMs={5000} />); });
      expect(host.textContent).not.toContain('could not load');
      await act(async () => { vi.advanceTimersByTime(5001); });
      await act(async () => { await Promise.resolve(); });
      expect(host.textContent).toContain('Your personal Today could not load. Your classes below still work.');
    } finally { vi.useRealTimers(); }
  });
});

describe('App wiring (LOW: fails if the M1 save/load hooks are removed from App.tsx)', () => {
  it('App passes the L3 sources, the stores and the settings screen to the Today mount (SpaceTodayTop, flag from #478)', async () => {
    const { readFileSync } = await import('node:fs');
    const app = readFileSync('src/earlier/EarlierApp.tsx', 'utf8');
    const mount = app.slice(app.indexOf('<SpaceTodayTop'), app.indexOf('/>', app.indexOf('<PersonaSettings client')) + 2);
    expect(mount).toContain('personalDepsFor(supabase');
    expect(mount).toContain('persist={supabase ? personalPersistFor(supabase');
    expect(mount).toContain('<PersonaSettings client={supabase');
    // #478: the shared flag (env or coach_persona.prefs.space) lives in SpaceTodayTop; App passes no `enabled`.
    expect(mount).not.toMatch(/enabled=/);
    // QA-E2E D1: the coach name loads after the academy; Today reloads when it arrives (no "Hi there").
    expect(mount).toMatch(/reloadKey=\{`[^`]*\$\{coachName\}/);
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
