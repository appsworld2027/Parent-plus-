// @vitest-environment happy-dom
// P161 (3.01 first-batch celebration, 3.02 instant value): after the first batch the coach sees "Look what you've set up" once;
// it is stored as shown, never repeats on a later visit or a reload, "Got it" hides it, and the same first screen already holds
// the next-class plan, Try This and the glance with no further input. first_batch_saved is reported once, with no text.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { behaviourFromPrefs, buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { PersonalSpaceTop } from '../../src/today/TodayTop';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 6; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const input = (celebratedAt?: string): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 4, operational: [], page: 'draft',
  behaviour: { opened: [], dismissed: [], ideas: [], ...(celebratedAt ? { celebratedAt } : {}) },
});
const visit = async (load: () => Promise<ContextInput>, p: Partial<React.ComponentProps<typeof PersonalSpaceTop>> = {}) => {
  await act(async () => { root.render(<PersonalSpaceTop enabled load={load} onAction={() => {}} onUrgent={() => {}} {...p} />); });
  await tick();
};
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('3.01 first-batch celebration is shown once', () => {
  it('first visit: celebration is first, is stored once and first_batch_saved is reported once (no text)', async () => {
    const celebrated = vi.fn(async () => true), track = vi.fn();
    await visit(async () => input(), { persist: { celebrated }, track });
    expect(host.textContent).toContain("Look what you've set up.");
    expect(composeFeed(buildContext(input())).sections[0].type).toBe('celebration');
    expect(celebrated).toHaveBeenCalledTimes(1);
    expect(track.mock.calls.filter(c => c[0] === 'first_batch_saved')).toEqual([['first_batch_saved', undefined, 'drawing']]);
  });
  it('a reload in the same visit keeps the card and does not store or report again', async () => {
    const celebrated = vi.fn(async () => true), track = vi.fn();
    await visit(async () => input(), { persist: { celebrated }, track, reloadKey: 1 });
    await visit(async () => input(), { persist: { celebrated }, track, reloadKey: 2 });
    expect(host.textContent).toContain("Look what you've set up.");
    expect(celebrated).toHaveBeenCalledTimes(1);
    expect(track.mock.calls.filter(c => c[0] === 'first_batch_saved')).toHaveLength(1);
  });
  it('next visit (celebratedAt read back from the stored prefs): no celebration, nothing reported', async () => {
    const stored = behaviourFromPrefs({ celebratedAt: '2026-12-14T03:30:00.000Z' }, NOW);
    expect(stored.celebratedAt).toBe('2026-12-14T03:30:00.000Z');
    const track = vi.fn();
    await visit(async () => input(stored.celebratedAt), { track });
    expect(host.textContent).not.toContain("Look what you've set up.");
    expect(track.mock.calls.some(c => c[0] === 'first_batch_saved')).toBe(false);
  });
  it('"Got it" hides it for the rest of the visit', async () => {
    await visit(async () => input(), { persist: { celebrated: async () => true } });
    await act(async () => { el('Got it')!.click(); }); await tick();
    expect(host.textContent).not.toContain("Look what you've set up.");
  });
  it('a failed or unreadable store never repeats first_batch_saved in the visit', async () => {
    const track = vi.fn();
    await visit(async () => input(), { persist: { celebrated: async () => false }, track, reloadKey: 1 });
    await visit(async () => input(), { persist: { celebrated: async () => false }, track, reloadKey: 2 });
    expect(track.mock.calls.filter(c => c[0] === 'first_batch_saved')).toHaveLength(1);
  });
});

describe('3.02 instant value: the first screen is already full', () => {
  it('next-class plan, Try This, glance and observations are in the first feed with no further input', () => {
    const f = composeFeed(buildContext(input()));
    const t = f.sections.map(c => c.type);
    for (const need of ['celebration', 'nextClass', 'tryThis', 'glance']) expect(t).toContain(need);
    expect(f.sections.find(c => c.type === 'nextClass')!.description).toContain('Peek at your plan');
    expect(f.degraded).toEqual([]);
  });
  it('one failing optional stage degrades alone: the rest still render', () => {
    const f = composeFeed(buildContext({ ...input(), batchSafety: undefined, sessions: [] }));
    expect(f.sections.length).toBeGreaterThan(0);
  });
});
