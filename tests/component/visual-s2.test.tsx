// @vitest-environment happy-dom
// QA visual audit S2 (V1-04, V2-37, V2-13, V2-14, V1-02/QA-DEF-6308). Services are mocked; data is fictional.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'uuid' }));
vi.mock('../../src/observations/localDrafts', () => ({ observationDrafts: { read: async () => null, save: async () => 'saved', clear: async () => {}, token: () => ({}) } }));
vi.mock('../../src/photos/PhotoControl', () => ({ PhotoControl: () => null }));
vi.mock('../../src/observations/ParentModuleReview', () => ({ ParentModuleReview: () => null }));
const ctx = vi.hoisted(() => ({ hang: false }));
vi.mock('../../src/observations/service', async () => ({
  ...(await vi.importActual<object>('../../src/observations/service')),
  loadObservationContext: async () => { if (ctx.hang) await new Promise(() => {}); return { batches: [], students: [], enrolments: [], sessions: [] }; },
  listObservations: async () => ({ observations: [], more: false }),
}));
vi.mock('../../src/roster/familiesService', () => ({ loadFamilies: async () => [] }));
import { PublicView, publicRefFromPath } from '../../src/coachpage/PublicCoachPage';
import { VisitorForm } from '../../src/visitors/VisitorForm';
import { ObservationsScreen } from '../../src/observations/ObservationsScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { BUSY_RELEASE_MS, SAVE_WAIT_MESSAGE, showInlineNotice, useBusyRelease } from '../../src/ui/saveGuard';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
const button = (name: string) => [...host.querySelectorAll('[role="button"],button')].find(b => (b.getAttribute('aria-label') ?? b.textContent) === name) as HTMLElement | undefined;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); ctx.hang = false; });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); });

describe('V1-04 enquiry form boxes have visible, associated labels', () => {
  it('every box has a visible label whose id the box points to', async () => {
    await render(<VisitorForm token="t" client={{ rpc: async () => ({ data: [], error: null }) } as never} v4plus={false} />);
    const inputs = [...host.querySelectorAll('input,textarea')] as HTMLElement[];
    expect(inputs.length).toBeGreaterThanOrEqual(3);
    for (const el of inputs) {
      const id = el.getAttribute('aria-labelledby'); expect(id, 'aria-labelledby').toBeTruthy();
      const label = host.querySelector(`[id="${id}"]`); expect(label?.textContent?.trim().length, id!).toBeGreaterThan(2);
      expect(label!.textContent).toBe(el.getAttribute('aria-label'));
    }
  });
});

describe('V2-37 guest error screens', () => {
  it('a failed load says one calm thing and offers Try again and Go to home', async () => {
    const retry = vi.fn();
    await render(<PublicView state="error" onRetry={retry} />);
    expect(host.textContent).toContain('This page could not load.');
    await act(async () => { button('Try again')!.click(); }); expect(retry).toHaveBeenCalledTimes(1);
    expect(button('Go to home')).toBeTruthy();
  });
  it('an unavailable page still gives a way home (no dead end)', async () => {
    await render(<PublicView state={{ page: null }} />);
    expect(host.textContent).toContain('This page is not available.'); expect(button('Go to home')).toBeTruthy(); expect(button('Try again')).toBeUndefined();
  });
});

describe('V2-13 Post tab is never blank', () => {
  const mountPost = () => render(<FeedbackProvider><ObservationsScreen academy={{ id: 'ac', timezone: 'Asia/Kolkata' } as never} owner="o" onDirtyChange={() => {}} onBusyChange={() => {}} onViewChange={() => {}} /></FeedbackProvider>);
  it('while loading, a line explains why Refresh is faded', async () => {
    ctx.hang = true; await mountPost(); expect(host.textContent).toContain('Getting your Post screen ready');
  });
  it('with no batches it says what to do next', async () => {
    await mountPost(); expect(host.textContent).toContain('no active batches yet'); expect(host.textContent).toContain('Students');
  });
});

describe('V2-14 save wait message', () => {
  it('is one message: the inline line skips it because the notice card already shows it', () => {
    expect(showInlineNotice(SAVE_WAIT_MESSAGE)).toBe(false); expect(showInlineNotice('Batch saved.')).toBe(true); expect(showInlineNotice('')).toBe(false);
  });
  it('a busy flag that never reports back stops blocking navigation after the release time', async () => {
    vi.useFakeTimers(); const release = vi.fn();
    const Probe = ({ busy }: { busy: boolean }) => { useBusyRelease(busy, release); return null; };
    await act(async () => { root.render(<Probe busy />); });
    await act(async () => { vi.advanceTimersByTime(BUSY_RELEASE_MS - 1); }); expect(release).not.toHaveBeenCalled();
    await act(async () => { vi.advanceTimersByTime(2); }); expect(release).toHaveBeenCalledTimes(1);
  });
  it('a save that finishes in time is never force-released', async () => {
    vi.useFakeTimers(); const release = vi.fn();
    const Probe = ({ busy }: { busy: boolean }) => { useBusyRelease(busy, release); return null; };
    await act(async () => { root.render(<Probe busy />); }); await act(async () => { root.render(<Probe busy={false} />); });
    await act(async () => { vi.advanceTimersByTime(BUSY_RELEASE_MS * 2); }); expect(release).not.toHaveBeenCalled();
  });
});

describe('V1-02 / QA-DEF-6308 a shared /c/<slug> link opens the public page, not coach sign-in', () => {
  it('on current code (default-on lock from #622) a slug link resolves to a public ref with the env unset', () => {
    const saved = process.env.EXPO_PUBLIC_PERSONALISED_SPACE; delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE;
    try { expect(publicRefFromPath('/c/fictional-clay')).toEqual({ kind: 'slug', ref: 'fictional-clay' }); }
    finally { if (saved !== undefined) process.env.EXPO_PUBLIC_PERSONALISED_SPACE = saved; }
  });
});
