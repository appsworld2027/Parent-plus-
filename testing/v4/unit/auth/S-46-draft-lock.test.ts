// @vitest-environment happy-dom
// S-46 (CP-A4, rule 10 "unsent drafts 7 days after session end"): unsent drafts stay locked to the coach for up to 7 days.
// Independent oracle: docs/product/coach-plus-pm-pack/05-scenarios.md S-46, 08-rules-states-data.md rule 10, prototype A.expire.
// Behaviour is driven through the REAL AuthProvider and the REAL draft stores; only the network client, the device
// storage driver (an in-memory Map), react-native and the feedback context are replaced. No product file is edited.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => {
  const store = new Map<string, string>();
  const state: { userId: string | null; listener: ((event: string, session: unknown) => void) | null } = { userId: null, listener: null };
  const sessionFor = (id: string | null) => id ? { access_token: 't', refresh_token: 'r', user: { id, email: `${id}@example.test`, email_confirmed_at: '2026-01-01T00:00:00Z' } } : null;
  const supabase = {
    auth: {
      getSession: async () => ({ data: { session: sessionFor(state.userId) }, error: null }),
      getUser: async () => ({ data: { user: sessionFor(state.userId)?.user ?? null }, error: null }),
      onAuthStateChange: (cb: (event: string, session: unknown) => void) => { state.listener = cb; return { data: { subscription: { unsubscribe() { state.listener = null; } } } }; },
      signOut: async () => ({ error: null }), startAutoRefresh() {}, stopAutoRefresh() {}, exchangeCodeForSession: async () => ({ error: null }),
    },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { id: 'academy-1', name: 'Fictional Academy', timezone: 'Asia/Kolkata', currency: 'INR' }, error: null }) }) }) }),
  };
  return { store, state, supabase, sessionFor };
});
vi.mock('react-native', () => ({ Platform: { OS: 'ios' }, AppState: { currentState: 'active', addEventListener: () => ({ remove() {} }) }, Linking: { getInitialURL: async () => null, addEventListener: () => ({ remove() {} }) } }));
vi.mock('../../../../src/auth/client', () => ({ supabase: h.supabase }));
vi.mock('../../../../src/deviceStorage', () => ({ deviceStorage: {
  getItem: async (k: string) => h.store.get(k) ?? null, setItem: async (k: string, v: string) => { h.store.set(k, v); }, removeItem: async (k: string) => { h.store.delete(k); } } }));
vi.mock('../../../../src/ui/ActionFeedback', () => ({ useFeedback: () => ({ show() {}, dismiss() {} }) }));
vi.mock('../../../../src/parent/feedbackJourney', () => ({ clearFeedbackJourney() {} }));

import { AuthProvider } from '../../../../src/auth/AuthProvider';
import { attendanceDrafts } from '../../../../src/classes/localDrafts';
import { observationDrafts } from '../../../../src/observations/localDrafts';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const DAY = 24 * 60 * 60 * 1000;
const NOW = Date.parse('2026-12-10T10:00:00.000Z');
const COACH_A = 'aaaaaaaa-0000-4000-8000-000000000001';
const COACH_B = 'bbbbbbbb-0000-4000-8000-000000000002';
const ACADEMY = 'cccccccc-0000-4000-8000-000000000003';
const agoIso = (ms: number) => new Date(NOW - ms).toISOString();
const attendance = (owner: string, savedAt: string) => ({ version: 1 as const, owner, academy: ACADEMY, session: 'sess-1', fingerprint: 'Batch A sample|2026-12-09T10:00Z', revision: 1, savedAt, marks: { 'kid-1': 'present' as const, 'kid-2': 'absent' as const } });
const observation = (owner: string, savedAt: string) => ({ version: 1 as const, owner, academy: ACADEMY, savedAt,
  draft: { id: 'obs-1', batch: 'batch-1', session: 'sess-1', audience: 'student' as const, recipients: ['kid-1'], note: 'Fictional private note', revision: 1, status: 'draft' as const } });

let root: Root | null = null; let host: HTMLElement | null = null;
async function settle() { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); }
async function signIn(userId: string) {
  h.state.userId = userId; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root!.render(React.createElement(AuthProvider, null, React.createElement('span', null, 'child'))); });
  await settle();
}
async function leave() { await act(async () => { root?.unmount(); }); root = null; host?.remove(); host = null; }

beforeEach(() => { h.store.clear(); h.state.userId = null; h.state.listener = null; vi.useFakeTimers({ toFake: ['Date'] }); vi.setSystemTime(NOW); });
afterEach(async () => { await leave(); vi.useRealTimers(); });

describe('S-46 unsent drafts stay locked to the coach for up to 7 days', () => {
  it('S-46 T1 same coach signing back in on day 7 still has the attendance and observation drafts (boundary: exactly 7 days)', async () => {
    await attendanceDrafts.save(attendance(COACH_A, agoIso(7 * DAY)));
    await observationDrafts.save(observation(COACH_A, agoIso(7 * DAY)), observationDrafts.token());
    await signIn(COACH_A);
    expect((await attendanceDrafts.read())?.owner).toBe(COACH_A);
    expect((await attendanceDrafts.read())?.marks).toEqual({ 'kid-1': 'present', 'kid-2': 'absent' });
    expect((await observationDrafts.read())?.draft.note).toBe('Fictional private note');
  });

  it('S-46 T2 on day 6 23:59 the drafts are kept; on day 8 they are gone (the 7 day limit is enforced, not just claimed)', async () => {
    await attendanceDrafts.save(attendance(COACH_A, agoIso(7 * DAY - 60_000)));
    await signIn(COACH_A);
    expect(await attendanceDrafts.read()).not.toBeNull();
    await leave(); h.store.clear();
    await attendanceDrafts.save(attendance(COACH_A, agoIso(8 * DAY)));
    await observationDrafts.save(observation(COACH_A, agoIso(8 * DAY)), observationDrafts.token());
    await signIn(COACH_A);
    expect(await attendanceDrafts.read()).toBeNull();
    expect(await observationDrafts.read()).toBeNull();
  });

  it('S-46 T3 another coach signing in on the same device cannot read the first coach drafts', async () => {
    await attendanceDrafts.save(attendance(COACH_A, agoIso(1 * DAY)));
    await observationDrafts.save(observation(COACH_A, agoIso(1 * DAY)), observationDrafts.token());
    await signIn(COACH_B);
    const att = await attendanceDrafts.read(); const obs = await observationDrafts.read();
    expect(att === null || att.owner === COACH_B).toBe(true);
    expect(obs === null || obs.owner === COACH_B).toBe(true);
    // The normal slots never hold A's note. A's unexpired draft is parked under a key carrying A's id (so T6 can give it back); the native driver encrypts every value at rest.
    expect(JSON.stringify([...h.store.entries()].filter(([k]) => !k.includes('.parked.')).map(([, v]) => v))).not.toContain('Fictional private note');
  });

  it('S-46 T4 a session that the service ends (expiry, revoked) keeps the unsent drafts and the same coach finds them again', async () => {
    await attendanceDrafts.save(attendance(COACH_A, agoIso(2 * DAY)));
    await signIn(COACH_A);
    await act(async () => { h.state.listener?.('SIGNED_OUT', null); }); await settle();
    expect((await attendanceDrafts.read())?.owner).toBe(COACH_A);
    await leave(); await signIn(COACH_A);
    expect((await attendanceDrafts.read())?.marks).toEqual({ 'kid-1': 'present', 'kid-2': 'absent' });
  });

  it('S-46 T5 a corrupt stored draft does not crash sign in and is not shown to the next coach', async () => {
    h.store.set('parentplus.coach.attendance-draft.v1', '{not json');
    await signIn(COACH_B);
    expect(await attendanceDrafts.read()).toBeNull();
  });

  it('S-46 T6 coach A drafts survive coach B signing in and out on the same device; A signs back in on day 3 and finds them', async () => {
    await attendanceDrafts.save(attendance(COACH_A, agoIso(2 * DAY)));
    await signIn(COACH_B); await leave();
    vi.setSystemTime(NOW + 1 * DAY);
    await signIn(COACH_A);
    const back = await attendanceDrafts.read();
    expect(back?.owner, 'coach A drafts must stay locked to A for up to 7 days; AuthProvider deletes them when B signs in').toBe(COACH_A);
  });
  it('S-46 T7 both coaches keep their own drafts: B saves while A is parked, A returns and gets A, B returns and gets B; A cannot read B', async () => {
    await attendanceDrafts.save(attendance(COACH_A, agoIso(1 * DAY)));
    await signIn(COACH_B); expect(await attendanceDrafts.read()).toBeNull();
    await attendanceDrafts.save({ ...attendance(COACH_B, agoIso(0)), session: 'sess-b' }); await leave();
    await signIn(COACH_A); expect((await attendanceDrafts.read())?.owner).toBe(COACH_A); await leave();
    await signIn(COACH_B); expect((await attendanceDrafts.read())?.session).toBe('sess-b');
  });
  it('S-46 T8 a parked draft older than 7 days is deleted when its coach returns; observation drafts follow the same rule', async () => {
    await observationDrafts.save(observation(COACH_A, agoIso(2 * DAY)), observationDrafts.token());
    await attendanceDrafts.save(attendance(COACH_A, agoIso(2 * DAY)));
    await signIn(COACH_B); expect(await observationDrafts.read()).toBeNull(); await leave();
    vi.setSystemTime(NOW + 6 * DAY); await signIn(COACH_A);
    expect(await observationDrafts.read()).toBeNull(); expect(await attendanceDrafts.read()).toBeNull();
  });

});
