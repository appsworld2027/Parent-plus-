// @vitest-environment happy-dom
// 10.14 (P163): the coach's "How your page is doing" screen over pageStats, behind the personalisedSpace flag. Aggregate counts only. Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { PageStatsHost, SpacePageStatsEntry, SpaceFlagProvider } from '../../src/space/mount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const text = () => host.textContent ?? '';
const flag = (on: boolean) => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: on ? { space: true } : {} }, error: null }); return b; },
  rpc: async () => ({ data: null, error: null }),
});
const stats = (rows: unknown, error: unknown = null) => ({ from: () => { const b: any = { select: () => b, gte: () => b, order: () => b, limit: () => Promise.resolve({ data: rows, error }) }; return b; } });
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
const today = '2026-12-15';
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('page stats mount', () => {
  it('entry shows for the owner/admin/coach with the flag on, opens, and is hidden with the flag off', async () => {
    const onOpen = vi.fn();
    await render(<SpaceFlagProvider client={flag(true)} userId="c1"><SpacePageStatsEntry onOpen={onOpen} /></SpaceFlagProvider>);
    expect(text()).toContain('How your page is doing');
    await act(async () => { (host.querySelector('[aria-label="How your page is doing"]') as HTMLElement).click(); }); expect(onOpen).toHaveBeenCalled();
  });
  it('flag off: entry and screen render nothing', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    await render(<SpaceFlagProvider client={flag(false)} userId="c1"><SpacePageStatsEntry onOpen={vi.fn()} /><PageStatsHost client={stats([]) as never} today={today} /></SpaceFlagProvider>);
    expect(host.innerHTML).toBe('');
  });
  it('shows aggregate lines only: views, requests, most-asked questions; no visitor identity', async () => {
    await render(<SpaceFlagProvider client={flag(true)} userId="c1"><PageStatsHost client={stats([{ day: '2026-12-14', views: 12, requests: 2, questions: { fees: 5, timings: 3, 'Fictional Kid 98': 1 } }]) as never} today={today} /></SpaceFlagProvider>);
    for (const x of ['12 page views in the last 28 days', '2 requests to join', 'Most asked: Fees (5), Class timings (3), Other questions (1)']) expect(text()).toContain(x);
    expect(text()).not.toMatch(/Fictional Kid|98/);
  });
  it('empty: says nothing has happened yet, no zeros', async () => {
    await render(<SpaceFlagProvider client={flag(true)} userId="c1"><PageStatsHost client={stats([]) as never} today={today} /></SpaceFlagProvider>);
    expect(text()).toContain('No visits yet'); expect(text()).not.toMatch(/\b0 page views/);
  });
  it('load failure: one plain message and no partial numbers', async () => {
    await render(<SpaceFlagProvider client={flag(true)} userId="c1"><PageStatsHost client={stats(null, { message: 'x' }) as never} today={today} /></SpaceFlagProvider>);
    expect(text()).toContain('could not load'); expect(text()).not.toMatch(/page views/);
  });
});
