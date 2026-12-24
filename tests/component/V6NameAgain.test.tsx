// @vitest-environment happy-dom
// Step 2 shown again from step 3: the points of the independent review of #824. Fictional data only.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const seen = vi.hoisted(() => ({ props: null as any, saved: null as any, calls: [] as string[], held: false, coach: 'Ananya', ask: null as any, refuse: false, broken: false, other: false, known: null as any, slow: null as null | Promise<void> }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } }, academy: { id: 'a1', name: 'Fictional Arts' }, refreshAcademy: () => seen.calls.push('refresh'), logout: () => seen.calls.push('signed out') }) }));
vi.mock('../../src/auth/client', () => ({ supabase: { from: () => ({ update: () => ({ eq: async () => { await seen.slow; seen.calls.push('saved'); return { error: null }; } }) }) } }));
vi.mock('../../src/onboarding/SetupV6', () => ({ SetupV6: (p: any) => { seen.props = p; return null; } }));
vi.mock('../../src/onboarding/homeGate', () => ({ noteStepThree: (u: string) => seen.calls.push(`step3 ${u}`) }));
vi.mock('../../src/ui/ActionFeedback', () => ({ useFeedback: () => ({ show: () => {} }) }));
vi.mock('../../src/ui/v6/look', () => ({ useLook: () => ({ coach: { name: seen.coach, home: 'drawing' }, t: (k: string) => k }) }));
vi.mock('../../src/v6/shell/context', () => ({ useUnsaved: (d: boolean) => { seen.held = d; }, useShell: () => ({ hold: (d: boolean) => { seen.held = d; }, leave: (then: () => void) => { if (seen.held) seen.calls.push('asked'); else then(); } }) }));
vi.mock('../../src/v6/invited/profileStore', () => ({ supabaseProfileStore: { load: async () => { if (seen.broken) throw new Error('unread'); return { owner: 'Fictional Asha', callName: '', gender: 'F', expertise: ['drawing'], hiddenOther: seen.other, ...seen.known }; }, save: async (p: any) => { seen.calls.push(`profile ${p.name} ${p.expertise.join()}`); seen.saved = p; return !seen.refuse; } } }));
vi.mock('../../src/v6/shell/Frame', () => ({ Page: (p: any) => { seen.props = p; return p.children; } }));
vi.mock('../../src/ui/v6/states', () => ({ Loading: () => 'loading', ErrorCard: () => 'failed' }));
vi.mock('../../src/ui/v6/Sheet', () => ({ Ask: (p: any) => { seen.ask = p; return null; } }));
import { NameAgain } from '../../src/v6/week/NameAgain';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: ReturnType<typeof createRoot>;
const back = vi.fn(() => seen.calls.push('back'));
const draw = async () => { root = createRoot(document.createElement('div')); await act(async () => { root.render(<NameAgain academy="a1" onBack={back} />); }); };
const run = async (fn: () => unknown) => { await act(async () => { fn(); await Promise.resolve(); }); };
beforeEach(() => { Object.assign(seen, { props: null, calls: [], held: false, coach: 'Ananya', ask: null, refuse: false, broken: false, other: false, known: null, slow: null }); });
afterEach(() => { act(() => root.unmount()); });

describe('the academy name, again', () => {
  it('Back with a changed name asks first', async () => {
    await draw(); await run(() => seen.props.set({ academy: 'Fictional Studio' })); await run(() => seen.props.onBack());
    expect(seen.calls).toEqual(['asked']);
  });
  it('Back with nothing changed shows Your profile, never step 3 again (QA-DEF-13564); Continue goes on to step 3', async () => {
    await draw(); await run(() => seen.props.onBack()); expect(seen.calls).toEqual([]); expect(seen.props.step).toBe('profile'); expect(seen.props.v).toMatchObject({ owner: 'Fictional Asha', gender: 'F', expertise: ['drawing'] });
    await run(() => seen.props.onNext()); expect(seen.props.step).toBe('academy'); expect(seen.calls).toEqual([]); await run(() => seen.props.onNext()); expect(seen.calls).toEqual(['back']);
  });
  const toProfile = async () => { await draw(); await run(() => seen.props.onBack()); };
  it('a changed profile is saved once, step 2 follows, and the app is read again after it', async () => {
    await toProfile(); await run(() => seen.props.set({ owner: 'Fictional Meera' })); await run(() => seen.props.onPickSubject('chess')); expect(seen.held).toBe(true); await run(() => seen.props.onNext());
    expect(seen.calls).toEqual(['profile Fictional Meera drawing,chess']); expect(seen.props.step).toBe('academy'); await run(() => seen.props.onNext()); expect(seen.calls.slice(1)).toEqual(['back', 'step3 u1', 'refresh']);
  });
  it('a profile that was not saved keeps the words and says so', async () => {
    await toProfile(); seen.refuse = true; await run(() => seen.props.set({ owner: 'Fictional Meera' })); await run(() => seen.props.onNext()); expect(seen.props.step).toBe('profile'); expect(seen.props.v.owner).toBe('Fictional Meera'); expect(seen.props.errors.name).toBe('a_invite.not-saved');
  });
  it('without a name nothing is saved', async () => { await toProfile(); await run(() => seen.props.set({ owner: ' ' })); await run(() => seen.props.onNext()); expect(seen.calls).toEqual([]); expect(seen.props.errors.name).toBeTruthy(); });
  it('a name put right is what parents read too; a name the coach chose for that stays (review P297)', async () => {
    seen.known = { owner: 'Ahsa Rao', callName: 'Ahsa' }; await toProfile(); expect(seen.props.v.callName).toBe(''); await run(() => seen.props.set({ owner: 'Asha Rao' })); await run(() => seen.props.onNext()); expect(seen.saved).toMatchObject({ name: 'Asha Rao', callName: 'Asha' });
    act(() => root.unmount()); seen.known = { owner: 'Ahsa Rao', callName: 'Coach A' }; await toProfile(); expect(seen.props.v.callName).toBe('Coach A'); await run(() => seen.props.set({ owner: 'Asha Rao' })); await run(() => seen.props.onNext()); expect(seen.saved).toMatchObject({ name: 'Asha Rao', callName: 'Coach A' });
  });
  it('Back waits while a new academy name is being saved, so no word typed on Your profile is jumped over (review P297)', async () => {
    let answer = () => {}; seen.slow = new Promise<void>(done => { answer = done; }); await draw(); await run(() => seen.props.set({ academy: 'Fictional Studio' })); await run(() => seen.props.onNext()); expect(seen.props.busy).toBe(true);
    await run(() => seen.props.onBack()); expect(seen.props.step).toBe('academy'); expect(seen.calls).toEqual([]); await run(async () => { answer(); await seen.slow; }); expect(seen.calls).toEqual(['saved', 'back', 'step3 u1', 'refresh']);
  });
  it('a coach whose only subject is an earlier "Other" goes on, and can put a name right (review P297)', async () => {
    seen.known = { expertise: [] }; seen.other = true; await toProfile(); await run(() => seen.props.onNext()); expect(seen.props.step).toBe('academy'); expect(seen.calls).toEqual([]);
    await run(() => seen.props.onBack()); await run(() => seen.props.set({ owner: 'Fictional Meera' })); await run(() => seen.props.onNext()); expect(seen.calls).toEqual(['profile Fictional Meera ']); expect(seen.props.step).toBe('academy');
  });
  it('a coach with no subject at all is still asked for one before a change is saved', async () => { seen.known = { expertise: [] }; await toProfile(); await run(() => seen.props.set({ owner: 'Fictional Meera' })); await run(() => seen.props.onNext()); expect(seen.calls).toEqual([]); expect(seen.props.errors.expertise).toBeTruthy(); });
  it('a profile that cannot be read is never shown empty', async () => { seen.broken = true; await toProfile(); expect(seen.props.step).toBeUndefined(); expect(seen.props.title).toBe('common.your-profile'); });
  it('Back on Your profile asks before signing out, as in the first setup', async () => {
    await toProfile(); expect(seen.ask.visible).toBe(false); await run(() => seen.props.onBack()); expect(seen.ask.visible).toBe(true); expect(seen.calls).toEqual([]); await run(() => seen.ask.onYes()); expect(seen.ask.visible).toBe(false); expect(seen.props.step).toBe('profile');
    await run(() => seen.props.onBack()); await run(() => seen.ask.onNo()); expect(seen.calls).toEqual(['signed out']);
  });
  it('after a rename, setup still opens at step 3', async () => {
    await draw(); await run(() => seen.props.set({ academy: 'Fictional Studio' })); await run(() => seen.props.onNext());
    expect(seen.calls).toEqual(['saved', 'back', 'step3 u1', 'refresh']);
  });
  it('an academy joined here is read again on the way to step 3, also after a look at Your profile', async () => {
    await draw(); await run(() => seen.props.link.onLinked('Sunrise')); await run(() => seen.props.onBack()); await run(() => seen.props.onNext());
    expect(seen.calls).toEqual([]); await run(() => seen.props.onNext()); expect(seen.calls).toEqual(['back', 'step3 u1', 'refresh']);
  });
  it('an owner with no display name is not shown a name field that cannot be typed in', async () => {
    seen.coach = ''; await draw(); expect(seen.props.v.owner.trim()).not.toBe('');
  });
  it('leaves the notices to the app, so none is drawn twice', async () => { await draw(); expect(seen.props.noToast).toBe(true); });
});
