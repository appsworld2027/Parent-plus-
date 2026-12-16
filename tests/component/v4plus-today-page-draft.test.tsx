// @vitest-environment happy-dom
// 3.02 (lane 302): the personalised Today makes sure the coach has a private page draft, and a failure never breaks Today.
// Flag off: nothing loads and nothing is written. Fictional data; the page client is a fake with a one-row store.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { buildContext, composeFeed } from '../../src/experience';
import { loadPersonalInput, personalDepsFor, PersonalSpaceTop, type PersonalDeps } from '../../src/today/TodayTop';
import { ananya, NOW } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });

const academy = { id: 'academy-fictional', timezone: 'Asia/Kolkata', role: 'owner' as const };
const deps = (over: Partial<PersonalDeps> = {}): PersonalDeps => ({ roster: async () => ({ batches: ananya.batches, students: [{ archived_at: null }] }), sessions: async () => ananya.sessions, ...over });
const load = (over: Partial<PersonalDeps> = {}) => loadPersonalInput({ academy, coachName: 'Ananya Rao', now: NOW, heldUpdates: 0, overdueFees: 0 }, deps(over));
const stored = { persona: null as never, declaredCoachType: null, prefs: {} };

describe('3.02 Today ensures a private page draft', () => {
  it('asks the ensure-draft stage once per load with the coach persona, and the page reads as a draft', async () => {
    const ensure = vi.fn(async () => 'created' as const);
    const i = await load({ ensurePageDraft: ensure, page: async () => 'none' });
    expect(ensure).toHaveBeenCalledTimes(1);
    expect((ensure.mock.calls[0] as unknown[])[0]).toMatchObject({ primary: 'drawing' });
    expect(i.page).toBe('draft');
  });
  it('a stage that throws, rejects or never answers leaves Today loading normally (degrades alone)', async () => {
    for (const ensurePageDraft of [async () => { throw new Error('rpc'); }, () => Promise.reject(new Error('x')), (() => { throw new Error('sync'); }) as never]) {
      const i = await load({ ensurePageDraft, page: async () => 'none' });
      expect(i.page).toBe('none');
      expect(composeFeed(buildContext(i)).sections.length).toBeGreaterThan(0);
    }
    vi.useFakeTimers();
    const p = load({ ensurePageDraft: () => new Promise(() => {}), page: async () => 'none' });
    await vi.advanceTimersByTimeAsync(10_000);
    expect((await p).page).toBe('none');
  });
  it('failed or skipped outcomes do not change the page state', async () => {
    for (const o of ['failed', 'skipped'] as const) expect((await load({ ensurePageDraft: async () => o, page: async () => 'none' })).page).toBe('none');
  });
  it('an unreadable stored persona (fail closed) writes no draft', async () => {
    const ensure = vi.fn(async () => 'created' as const);
    await load({ ensurePageDraft: ensure, persona: async () => ({ ...stored, error: 'Could not load your look.' }) });
    expect(ensure).not.toHaveBeenCalled();
  });
  it('flag off (disabled mount): nothing loads and nothing is written', async () => {
    const ensure = vi.fn(async () => 'created' as const); const loader = vi.fn(() => load({ ensurePageDraft: ensure }));
    await act(async () => { root.render(<PersonalSpaceTop enabled={false} load={loader} onAction={() => {}} onUrgent={() => {}} />); });
    expect(loader).not.toHaveBeenCalled(); expect(ensure).not.toHaveBeenCalled(); expect(host.innerHTML).toBe('');
  });
});

describe('3.02 wired through personalDepsFor (fake rpc, one-row store)', () => {
  const store = () => {
    const calls: string[] = []; const page = { status: 'off', token: null, values: { activity: '', about: '', age_group: '', area: '', price_note: '' }, v2: {}, published: null };
    const client = { from: () => ({}), rpc: async (name: string, a?: Record<string, string>) => { calls.push(name);
      // 3.02 residual: the atomic RPC is "not deployed" in this fake, so Today falls back to the legacy read-then-save path (RPC path: tests/v4plus/ensure-draft-rpc.test.ts).
      if (name === 'ensure_coach_page_draft') return { data: null, error: { code: 'PGRST202', message: 'Could not find the function' } };
      if (name === 'save_coach_page') page.values = { activity: a!.p_activity, about: a!.p_about, age_group: a!.p_age_group, area: a!.p_area, price_note: a!.p_price_note };
      return { data: page, error: null }; } };
    return { calls, page, client };
  };
  it('saves one private draft across two Today loads and never publishes', async () => {
    const s = store(); const d = personalDepsFor(s.client as never, 'user-1');
    await load({ ensurePageDraft: d.ensurePageDraft }); await load({ ensurePageDraft: d.ensurePageDraft });
    expect(s.calls.filter(c => c === 'save_coach_page')).toHaveLength(1);
    expect(s.calls).not.toContain('publish_coach_page');
    expect(s.page.status).toBe('off'); expect(s.page.values.activity).not.toBe('');
  });
  it('does not overwrite a page the coach already filled', async () => {
    const s = store(); s.page.values.about = 'My own words about my class.';
    await load({ ensurePageDraft: personalDepsFor(s.client as never, 'user-1').ensurePageDraft });
    expect(s.calls).not.toContain('save_coach_page'); expect(s.page.values.about).toBe('My own words about my class.');
  });
  it('a client whose rpc throws leaves Today working', async () => {
    const client = { from: () => ({}), rpc: async () => { throw new Error('down'); } };
    const i = await load({ ensurePageDraft: personalDepsFor(client as never, 'user-1').ensurePageDraft });
    expect(composeFeed(buildContext(i)).sections.length).toBeGreaterThan(0);
  });
});
