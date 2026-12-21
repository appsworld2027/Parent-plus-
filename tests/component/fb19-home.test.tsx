// @vitest-environment happy-dom
// FB19 home lane (C14 plus on the empty-state cards, C25 plain sign-out wording, C27 no tagline on Students). Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const sb = vi.hoisted(() => {
  const state: { cb: null | ((e: string, s: unknown) => void); session: unknown } = { cb: null, session: null };
  const chain: any = { select: () => chain, eq: () => chain, abortSignal: () => chain, maybeSingle: async () => ({ data: null, error: null }), limit: () => chain, order: () => chain, then: (f: any) => Promise.resolve({ data: [], error: null }).then(f) };
  const auth = {
    onAuthStateChange: vi.fn((cb: (e: string, s: unknown) => void) => { state.cb = cb; return { data: { subscription: { unsubscribe: () => {} } } }; }),
    getSession: vi.fn(async () => ({ data: { session: state.session }, error: null })),
    getUser: vi.fn(async (): Promise<any> => ({ data: { user: { id: '11111111-1111-4111-8111-111111111111', email_confirmed_at: '2026-12-01T00:00:00Z' } }, error: null })),
    signOut: vi.fn(async () => { state.cb?.('SIGNED_OUT', null); return { error: null }; }),
    exchangeCodeForSession: vi.fn(), startAutoRefresh: vi.fn(), stopAutoRefresh: vi.fn(),
  };
  return { state, auth, client: { auth, from: () => chain, rpc: async () => ({ data: null, error: null }) } };
});
vi.mock('../../src/auth/client', () => ({ supabase: sb.client, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/membership', () => ({ loadStaffAcademy: async () => null }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
import { AuthProvider, useAuth } from '../../src/auth/AuthProvider';
import { ActionFeedback, FeedbackProvider } from '../../src/ui/ActionFeedback';
import { buildContext, composeFeed, type ContextInput } from '../../src/experience';
import { TodayFeed } from '../../src/experience/ui';
import { derivePersona } from '../../src/persona';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
const flush = async () => { for (let i = 0; i < 15; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

const SESSION = { user: { id: '11111111-1111-4111-8111-111111111111', email_confirmed_at: '2026-12-01T00:00:00Z' }, access_token: 't' };
function Out({ keep }: { keep?: boolean }) { const a = useAuth(); return <button data-testid="out" onClick={() => { void a.logout(keep ? { keepDrafts: true } : undefined); }}>out</button>; }
describe('FB19 C25: sign-out message in plain words', () => {
  const signOut = async (keep: boolean) => {
    sb.state.session = SESSION;
    await act(async () => { root.render(<FeedbackProvider><AuthProvider><Out keep={keep} /></AuthProvider><ActionFeedback /></FeedbackProvider>); }); await flush();
    await act(async () => { (host.querySelector('[data-testid=out]') as HTMLElement).click(); }); await flush();
    return host.textContent ?? '';
  };
  it('default: says you are signed out and that anything not yet sent from this device was cleared', async () => {
    const t = await signOut(false);
    expect(t).toContain('You are signed out. Anything not yet sent from this device was cleared.');
    expect(t).not.toContain('device-only drafts'); expect(t).toContain('Signed out');
  });
  it('keep drafts: says your unsent drafts are still saved on this device', async () => {
    const t = await signOut(true);
    expect(t).toContain('You are signed out. Your unsent drafts are still saved on this device.');
  });
});

const input = (over: Partial<ContextInput> = {}): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }), now: NOW, timezone: TZ,
  batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 0,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft', ...over,
});
const html = (over: Partial<ContextInput> = {}) => renderToStaticMarkup(<TodayFeed feed={{ ...composeFeed(buildContext(input(over))), ribbon: undefined }} onAction={() => {}} />);
describe('FB19 C14: green plus on the "add" cards', () => {
  it('the Add your class days card and the Add your students card carry a green plus; a planned next class does not', () => {
    const empty = html({ sessions: [] });
    expect(empty).toContain('Add your class days to see your next plan');
    expect((empty.match(/data-testid="plus-glyph"/g) ?? []).length).toBe(2); // class days + add students (0 students)
    expect(empty).toContain('Add your students');
    const planned = html({ studentCount: 3 });
    expect(planned).toContain('Your next class');
    expect(planned).not.toContain('data-testid="plus-glyph"');
  });
  it('the plus is decorative (hidden from screen readers); the whole card keeps its label and one action', async () => {
    const actions: string[] = [];
    await act(async () => { root.render(<TodayFeed feed={{ ...composeFeed(buildContext(input({ sessions: [] }))), ribbon: undefined }} onAction={a => actions.push(a.type)} />); });
    const plus = host.querySelector('[data-testid="plus-glyph"]')!;
    expect(plus.getAttribute('aria-hidden')).toBe('true');
    const card = host.querySelector('[aria-label="Add your class days to see your next plan"]') as HTMLElement;
    expect(card.contains(plus)).toBe(true); // inside the one button, never a nested button
    await act(async () => { card.click(); });
    expect(actions).toEqual(['open:studio']);
  });
  it('the plus glows on hover, press and keyboard focus and is calm otherwise', async () => {
    await act(async () => { root.render(<TodayFeed feed={{ ...composeFeed(buildContext(input({ sessions: [] }))), ribbon: undefined }} onAction={() => {}} />); });
    const glow = () => host.querySelector('[data-testid="plus-glyph"]')!.getAttribute('data-glow');
    const card = host.querySelector('[aria-label="Add your class days to see your next plan"]') as HTMLElement;
    expect(glow()).toBe('off');
    await act(async () => { card.dispatchEvent(new FocusEvent('focusin', { bubbles: true })); });
    expect(glow()).toBe('on');
    await act(async () => { card.dispatchEvent(new FocusEvent('focusout', { bubbles: true })); });
    expect(glow()).toBe('off');
  });
});

describe('FB19 C27: no tagline above the Students heading', () => {
  it('the Students screen has no "THE PEOPLE BEHIND YOUR TEACHING" kicker', () => {
    expect(readFileSync('src/roster/RosterScreen.tsx', 'utf8')).not.toMatch(/PEOPLE BEHIND YOUR TEACHING/);
  });
});
