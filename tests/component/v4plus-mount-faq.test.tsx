// @vitest-environment happy-dom
// L13 mount 5 (W3.3 slice 2, PR #491; 10.08): "Your answers for parents" (V4+ prototype identity card → route 'faqEdit',
// "What the page FAQ says when parents ask") opens the coach FAQ editor. Hidden for an academy-employed coach (the owner
// publishes the page, 16.10; prototype academyCoach()). Behind the shared personalisedSpace flag. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { FaqHost, SpaceFaqEntry, SpaceFlagProvider } from '../../src/space/mount';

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

describe('"Your answers for parents" entry', () => {
  it('flag on, owner: shows the prototype card and opens the editor', async () => {
    const onOpen = vi.fn();
    await render(<SpaceFlagProvider client={flag(true)} userId="coach-a"><SpaceFaqEntry role="owner" onOpen={onOpen} /></SpaceFlagProvider>);
    expect(text()).toContain('Your answers for parents');
    expect(text()).toContain('What the page FAQ says when parents ask');
    await act(async () => { byLabel('Your answers for parents')!.click(); });
    expect(onOpen).toHaveBeenCalledTimes(1);
  });
  it('academy-employed coach: hidden (the owner publishes the page)', async () => {
    await render(<SpaceFlagProvider client={flag(true)} userId="coach-a"><SpaceFaqEntry role="coach" onOpen={vi.fn()} /></SpaceFlagProvider>);
    expect(host.innerHTML).toBe('');
  });
  it('flag off: hidden', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    await render(<SpaceFlagProvider client={flag(false)} userId="coach-a"><SpaceFaqEntry role="owner" onOpen={vi.fn()} /></SpaceFlagProvider>);
    expect(host.innerHTML).toBe('');
  });
});

describe('FaqHost', () => {
  it('flag on: the editor loads the coach’s answers', async () => {
    const c = faqClient();
    await render(<SpaceFlagProvider client={flag(true)} userId="coach-a"><FaqHost client={c} /></SpaceFlagProvider>);
    expect(text()).toContain('Your answers for parents');
    expect(c.rpc).toHaveBeenCalledWith('get_my_coach_faq');
  });
  it('flag off: renders nothing and calls nothing', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    const c = faqClient();
    await render(<SpaceFlagProvider client={flag(false)} userId="coach-a"><FaqHost client={c} /></SpaceFlagProvider>);
    expect(host.innerHTML).toBe('');
    expect(c.rpc).not.toHaveBeenCalled();
  });
});
