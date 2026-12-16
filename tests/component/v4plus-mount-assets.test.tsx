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
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    await render(<SpaceFlagProvider client={client({})} userId="coach-a"><SpaceShareEntry role="owner" onOpen={vi.fn()} /></SpaceFlagProvider>);
    expect(host.innerHTML).toBe('');
  });
  it('no per-coach flag read: switching to another coach keeps it on, and the kill switch hides it', async () => {
    await render(<SpaceFlagProvider client={on} userId="coach-a"><SpaceShareEntry role="owner" onOpen={vi.fn()} /></SpaceFlagProvider>);
    expect(text()).toContain('Made for you to share');
    await render(<SpaceFlagProvider client={client('pending')} userId="coach-b"><SpaceShareEntry role="owner" onOpen={vi.fn()} /></SpaceFlagProvider>);
    expect(text()).toContain('Made for you to share');
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    await render(<SpaceFlagProvider client={on} userId="coach-b"><SpaceShareEntry role="owner" onOpen={vi.fn()} /></SpaceFlagProvider>);
    expect(host.innerHTML).toBe('');
  });
});

describe('AssetHost', () => {
  it('published page: the studio makes the assets from the snapshot', async () => {
    await render(<SpaceFlagProvider client={on} userId="coach-a"><AssetHost role="owner" load={async () => data()} pageOrigin={ORIGIN} onPublish={vi.fn()} /></SpaceFlagProvider>);
    expect(text()).toContain('Made for you to share');
    expect(text()).not.toContain('Appears after you publish');
  });
  it('not published: says so and Publish my page goes to the page', async () => {
    const onPublish = vi.fn();
    await render(<SpaceFlagProvider client={on} userId="coach-a"><AssetHost role="owner" load={async () => data({ snapshot: null })} pageOrigin={ORIGIN} onPublish={onPublish} /></SpaceFlagProvider>);
    expect(text()).toContain('Appears after you publish');
    await act(async () => { byLabel('Publish my page')!.click(); });
    expect(onPublish).toHaveBeenCalledTimes(1);
  });
  it('a failed load shows an honest error with Try again (no assets made)', async () => {
    const load = vi.fn(async () => { throw new Error('offline'); });
    await render(<SpaceFlagProvider client={on} userId="coach-a"><AssetHost role="owner" load={load} pageOrigin={ORIGIN} onPublish={vi.fn()} /></SpaceFlagProvider>);
    expect(text()).toContain('Could not load this right now.');
    await act(async () => { byLabel('Try again')!.click(); }); await tick();
    expect(load).toHaveBeenCalledTimes(2);
  });
  it('flag off: renders nothing and loads nothing', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    const load = vi.fn(async () => data());
    await render(<SpaceFlagProvider client={client({})} userId="coach-a"><AssetHost role="owner" load={load} pageOrigin={ORIGIN} onPublish={vi.fn()} /></SpaceFlagProvider>);
    expect(host.innerHTML).toBe('');
    expect(load).not.toHaveBeenCalled();
  });
});

describe('mount 6c: Share message (9.11 format selector, 9.12 message, 9.13 share controls) under the asset studio', () => {
  const sharing = async (d: Partial<AssetData> = {}, role: 'owner' | 'admin' | 'coach' = 'owner') =>
    render(<SpaceFlagProvider client={on} userId="coach-a"><AssetHost role={role} load={async () => data(d)} pageOrigin={ORIGIN} onPublish={vi.fn()} /></SpaceFlagProvider>);
  it('published page: the seven formats, a message with the page link and public text only, Share message and Copy link', async () => {
    await sharing();
    expect(text()).toContain('Share a message');
    for (const l of ['Page link', 'Visiting card', 'WhatsApp picture', 'Group icon', 'Brochure', 'QR code', 'WhatsApp Status']) expect(byLabel(`Format: ${l}`), l).not.toBeNull();
    expect(text()).toContain('Ananya Rao'); expect(text()).toContain(publishedSnap().url);
    expect(byLabel('Share message')).not.toBeNull(); expect(byLabel('Copy link')).not.toBeNull();
    expect(text()).toContain('No child names, no phone numbers.');
  });
  it('an admin sees it too; an academy coach sees nothing at all (16.10)', async () => {
    await sharing({}, 'admin'); expect(text()).toContain('Share a message');
    await sharing({}, 'coach'); expect(host.innerHTML).toBe('');
  });
  it('not published: no link and no message is offered (the page says to publish first)', async () => {
    await sharing({ snapshot: null });
    expect(text()).toContain('Appears after you publish');
    expect(byLabel('Share message')).toBeNull(); expect(text()).not.toContain(publishedSnap().url);
  });
  it('privacy (A8): a published field that names a child on the roster stops the message and the assets', async () => {
    await sharing({ snapshot: publishedSnap({ activity: 'Drawing for Riya' }), learnerTokens: ['riya'] });
    expect(byLabel('Share message')).toBeNull();
  });
  it('the studio and the share message use the same published snapshot (never the draft)', async () => {
    await sharing({ snapshot: publishedSnap({ activity: 'Chess', coachName: 'Meera Iyer' }) });
    expect(text()).toContain('Meera Iyer'); expect(text()).toContain('Chess');
  });
});
