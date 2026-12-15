// @vitest-environment happy-dom
// L13 mount 4 (W3.5 asset studio, PRs #463/#467): "Made for you to share" (prototype identity card → route 'assets') opens
// the asset studio from the coach's published page snapshot. Behind the shared personalisedSpace flag. Also QA P145 LOW 2:
// a flag read for one coach never shows for the next coach while that coach's read is pending. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { themeFor } from '../../src/identity';
import { AssetHost, SpaceFlagProvider, SpaceShareEntry, type AssetData } from '../../src/space/mount';
import { ORIGIN, publishedSnap } from '../v4plus/creative-fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const text = () => host.textContent ?? '';
const byLabel = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const client = (prefs: Record<string, unknown> | 'pending') => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b;
    b.maybeSingle = () => prefs === 'pending' ? new Promise(() => undefined) : Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs }, error: null }); return b; },
  rpc: async () => ({ data: null, error: null }),
});
const on = client({ space: true });
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
const data = (over: Partial<AssetData> = {}): AssetData => ({ snapshot: publishedSnap(), learnerTokens: [], theme: themeFor(null), ...over });
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('"Made for you to share" entry', () => {
  it('flag on: shows the prototype card and opens the studio', async () => {
    const onOpen = vi.fn();
    await render(<SpaceFlagProvider client={on} userId="coach-a"><SpaceShareEntry role="owner" onOpen={onOpen} /></SpaceFlagProvider>);
    expect(text()).toContain('Made for you to share');
    expect(text()).toContain('Cards, QR, brochure and WhatsApp images');
    await act(async () => { byLabel('Made for you to share')!.click(); });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
  it('QA P145 MEDIUM (16.10, D-V4P-L10-01): an academy-employed coach does not see it; an admin does', async () => {
    await render(<SpaceFlagProvider client={on} userId="coach-a"><SpaceShareEntry role="coach" onOpen={vi.fn()} /></SpaceFlagProvider>);
    expect(host.innerHTML).toBe('');
    await render(<SpaceFlagProvider client={on} userId="coach-a"><SpaceShareEntry role="admin" onOpen={vi.fn()} /></SpaceFlagProvider>);
    expect(text()).toContain('Made for you to share');
  });
  it('flag off: nothing is shown', async () => {
    await render(<SpaceFlagProvider client={client({})} userId="coach-a"><SpaceShareEntry role="owner" onOpen={vi.fn()} /></SpaceFlagProvider>);
    expect(host.innerHTML).toBe('');
  });
  it('QA P145 LOW 2: switching to another coach hides it until that coach’s own flag is read (no stale flag)', async () => {
    await render(<SpaceFlagProvider client={on} userId="coach-a"><SpaceShareEntry role="owner" onOpen={vi.fn()} /></SpaceFlagProvider>);
    expect(text()).toContain('Made for you to share');
    await render(<SpaceFlagProvider client={client('pending')} userId="coach-b"><SpaceShareEntry role="owner" onOpen={vi.fn()} /></SpaceFlagProvider>);
    expect(host.innerHTML).toBe('');
  });
});

describe('AssetHost', () => {
  it('published page: the studio makes the assets from the snapshot', async () => {
    await render(<SpaceFlagProvider client={on} userId="coach-a"><AssetHost load={async () => data()} pageOrigin={ORIGIN} onPublish={vi.fn()} /></SpaceFlagProvider>);
    expect(text()).toContain('Made for you to share');
    expect(text()).not.toContain('Appears after you publish');
  });
  it('not published: says so and Publish my page goes to the page', async () => {
    const onPublish = vi.fn();
    await render(<SpaceFlagProvider client={on} userId="coach-a"><AssetHost load={async () => data({ snapshot: null })} pageOrigin={ORIGIN} onPublish={onPublish} /></SpaceFlagProvider>);
    expect(text()).toContain('Appears after you publish');
    await act(async () => { byLabel('Publish my page')!.click(); });
    expect(onPublish).toHaveBeenCalledTimes(1);
  });
  it('a failed load shows an honest error with Try again (no assets made)', async () => {
    const load = vi.fn(async () => { throw new Error('offline'); });
    await render(<SpaceFlagProvider client={on} userId="coach-a"><AssetHost load={load} pageOrigin={ORIGIN} onPublish={vi.fn()} /></SpaceFlagProvider>);
    expect(text()).toContain('Could not load this right now.');
    await act(async () => { byLabel('Try again')!.click(); }); await tick();
    expect(load).toHaveBeenCalledTimes(2);
  });
  it('flag off: renders nothing and loads nothing', async () => {
    const load = vi.fn(async () => data());
    await render(<SpaceFlagProvider client={client({})} userId="coach-a"><AssetHost load={load} pageOrigin={ORIGIN} onPublish={vi.fn()} /></SpaceFlagProvider>);
    expect(host.innerHTML).toBe('');
    expect(load).not.toHaveBeenCalled();
  });
});
