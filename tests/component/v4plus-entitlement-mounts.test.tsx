// @vitest-environment happy-dom
// 16.10 (P162): every identity-asset entry takes its decision from sharingEntitlements, so an unknown or assistant role fails closed.
// "What the page FAQ says when parents ask") opens the coach FAQ editor. Hidden for an academy-employed coach (the owner
// publishes the page, 16.10; prototype academyCoach()). Behind the shared personalisedSpace flag. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { AssetHost, SpaceFaqEntry, SpaceFlagProvider, SpaceShareEntry } from '../../src/space/mount';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const text = () => host.textContent ?? '';
const byLabel = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const flag = (on: boolean) => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: on ? { space: true } : {} }, error: null }); return b; },
  rpc: async () => ({ data: null, error: null }),
});
const faqClient = () => ({ rpc: vi.fn(async (name: string) => name === 'get_my_coach_faq' ? { data: { answers: {}, published: null }, error: null } : { data: null, error: null }) });
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('16.10 entitlement on the mounted entries', () => {
  for (const role of ['assistant', 'superuser', undefined, 'coach']) {
    it(`role ${String(role)}: no sharing, FAQ or asset surface (fail closed)`, async () => {
      await render(<SpaceFlagProvider client={flag(true)} userId="coach-a"><SpaceShareEntry role={role as never} onOpen={vi.fn()} /><SpaceFaqEntry role={role as never} onOpen={vi.fn()} />
        <AssetHost role={role as never} load={async () => { throw new Error('must not load'); }} pageOrigin="https://x.test" onPublish={vi.fn()} /></SpaceFlagProvider>);
      expect(host.innerHTML).toBe('');
    });
  }
  for (const role of ['owner', 'admin'] as const) {
    it(`role ${role}: both entries show`, async () => {
      await render(<SpaceFlagProvider client={flag(true)} userId="coach-a"><SpaceShareEntry role={role} onOpen={vi.fn()} /><SpaceFaqEntry role={role} onOpen={vi.fn()} /></SpaceFlagProvider>);
      expect(text()).toContain('Your answers for parents'); expect(host.querySelectorAll('[role=button],button,[aria-label]').length).toBeGreaterThanOrEqual(2);
    });
  }
});
