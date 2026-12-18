// @vitest-environment happy-dom
// QA M2 (G+1: empty, loading and error on every card). Every registered card type has honest copy for each state; the
// feed shows an error card for a card that failed (skipped) or whose source failed (degraded), an empty card when the
// source is empty, skeleton cards while loading, and a whole-feed error with "Try again" when the load fails.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { buildContext, CARD_REGISTRY, composeFeed, type CardDefinition, type ContextInput } from '../../src/experience';
import { CARD_STATES } from '../../src/experience/cardStates';
import { CARD_VIEWS, CardState, TodayFeed } from '../../src/experience/ui';
import { V4_THEME } from '../../src/identity';
import { derivePersona } from '../../src/persona';
import { PersonalSpaceTop } from '../../src/today/TodayTop';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 2,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft', ...over,
});
const html = (f: ReturnType<typeof composeFeed>) => renderToStaticMarkup(<TodayFeed feed={f} onAction={() => {}} onRetry={() => {}} />);

describe('every card has loading, empty and error copy', () => {
  it('each registered view type has three non-empty, distinct, honest lines', () => {
    for (const type of Object.keys(CARD_VIEWS)) {
      const c = CARD_STATES[type as keyof typeof CARD_STATES];
      expect(c, type).toBeDefined();
      expect(new Set([c.loading, c.empty, c.error]).size, type).toBe(3);
      for (const line of [c.loading, c.empty, c.error]) { expect(line.length).toBeGreaterThan(5); expect(line).not.toMatch(/\d+ (parents|families|seats)|guaranteed|best/i); }
    }
  });
  it('<CardState> draws each state labelled; error offers a 44 px "Try again"', () => {
    for (const state of ['loading', 'empty', 'error'] as const) {
      const h = renderToStaticMarkup(<CardState type="tryThis" state={state} theme={V4_THEME} onRetry={() => {}} />);
      expect(h).toContain(CARD_STATES.tryThis[state].replace(/'/g, '&#x27;'));
      expect(h).toContain(`data-testid="card-state-${state}"`);
      if (state === 'loading') expect(h).toContain('aria-busy="true"');
      if (state === 'error') expect(h).toMatch(/aria-label="Try again: [^"]+"[^>]*min-height:44px|min-height:44px[^>]*aria-label="Try again: /);
      else expect(h).not.toContain('Try again');
    }
  });
});

describe('the feed uses the states', () => {
  it('a source that failed shows its card\'s error state, not nothing (Try This degraded)', () => {
    const f = composeFeed(buildContext(input({ behaviour: { opened: [], dismissed: [], ideas: null as never } })));
    expect(f.degraded).toContain('tryThis');
    expect(html(f)).toContain(CARD_STATES.tryThis.error.replace(/'/g, '&#x27;'));
  });
  it('a card whose build throws shows its error state; the rest render', () => {
    const broken: CardDefinition = { ...CARD_REGISTRY.find(d => d.type === 'roadmap')!, build: () => { throw new Error('artwork missing'); } };
    const f = composeFeed(buildContext(input()), CARD_REGISTRY.map(d => (d.type === 'roadmap' ? broken : d)));
    const h = html(f);
    expect(h).toContain(CARD_STATES.roadmap.error);
    expect(h).toContain('data-testid="batch-ribbon"'); // FB18 B: the ribbon replaces the next-class card
  });
  it('an empty source shows its empty state (a batch with no class days yet: no observations)', () => {
    const f = composeFeed(buildContext(input({ batches: [ananya.batches[0]], sessions: [] })));
    expect(f.empty).toContain('insight');
    expect(html(f)).toContain(CARD_STATES.insight.empty);
  });
  it('a healthy feed shows no error or empty states', () => {
    const h = html(composeFeed(buildContext(input())));
    expect(h).not.toContain('data-testid="card-state-error"');
    expect(h).not.toContain('data-testid="card-state-empty"');
  });
});

describe('whole-feed loading and error (PersonalSpaceTop)', () => {
  let root: Root, host: HTMLElement;
  beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
  afterEach(async () => { await act(async () => { root.unmount(); }); });
  const tick = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };

  it('while loading: skeleton hero and cards, marked busy', async () => {
    await act(async () => { root.render(<PersonalSpaceTop enabled load={() => new Promise(() => {})} onAction={() => {}} onUrgent={() => {}} />); });
    expect(host.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(host.textContent).toContain(CARD_STATES.nextClass.loading);
  });
  it('a failed load shows one error card with "Try again"; a retry that works shows the feed', async () => {
    let fail = true;
    const load = vi.fn(async () => { if (fail) throw new Error('offline'); return input(); });
    await act(async () => { root.render(<PersonalSpaceTop enabled load={load} onAction={() => {}} onUrgent={() => {}} />); });
    await tick();
    expect(host.textContent).toContain('Your personal Today could not load. Your classes below still work.');
    fail = false;
    await act(async () => { (host.querySelector('[aria-label="Try again: personal Today"]') as HTMLElement).click(); });
    await tick();
    expect(load).toHaveBeenCalledTimes(2);
    expect(host.querySelector('[data-testid="batch-ribbon"]')).not.toBeNull(); // FB18 B: the ribbon replaces the next-class card
  });
});
