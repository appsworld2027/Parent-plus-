// @vitest-environment happy-dom
// Step 2 shown again from step 3: the points of the independent review of #824. Fictional data only.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
const seen = vi.hoisted(() => ({ props: null as any, calls: [] as string[], held: false, coach: 'Ananya' }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } }, academy: { id: 'a1', name: 'Fictional Arts' }, refreshAcademy: () => seen.calls.push('refresh') }) }));
vi.mock('../../src/auth/client', () => ({ supabase: { from: () => ({ update: () => ({ eq: async () => { seen.calls.push('saved'); return { error: null }; } }) }) } }));
vi.mock('../../src/onboarding/SetupV6', () => ({ SetupV6: (p: any) => { seen.props = p; return null; } }));
vi.mock('../../src/onboarding/homeGate', () => ({ noteStepThree: (u: string) => seen.calls.push(`step3 ${u}`) }));
vi.mock('../../src/ui/ActionFeedback', () => ({ useFeedback: () => ({ show: () => {} }) }));
vi.mock('../../src/ui/v6/look', () => ({ useLook: () => ({ coach: { name: seen.coach, home: 'drawing' }, t: (k: string) => k }) }));
vi.mock('../../src/v6/shell/context', () => ({ useUnsaved: (d: boolean) => { seen.held = d; }, useShell: () => ({ hold: (d: boolean) => { seen.held = d; }, leave: (then: () => void) => { if (seen.held) seen.calls.push('asked'); else then(); } }) }));
import { NameAgain } from '../../src/v6/week/NameAgain';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: ReturnType<typeof createRoot>;
const back = vi.fn(() => seen.calls.push('back'));
const draw = async () => { root = createRoot(document.createElement('div')); await act(async () => { root.render(<NameAgain academy="a1" onBack={back} />); }); };
const run = async (fn: () => unknown) => { await act(async () => { fn(); await Promise.resolve(); }); };
beforeEach(() => { Object.assign(seen, { props: null, calls: [], held: false, coach: 'Ananya' }); });
afterEach(() => { act(() => root.unmount()); });

describe('the academy name, again', () => {
  it('Back with a changed name asks first', async () => {
    await draw(); await run(() => seen.props.set({ academy: 'Fictional Studio' })); await run(() => seen.props.onBack());
    expect(seen.calls).toEqual(['asked']);
  });
  it('Back with nothing changed goes straight back', async () => { await draw(); await run(() => seen.props.onBack()); expect(seen.calls).toEqual(['back']); });
  it('after a rename, setup still opens at step 3', async () => {
    await draw(); await run(() => seen.props.set({ academy: 'Fictional Studio' })); await run(() => seen.props.onNext());
    expect(seen.calls).toEqual(['saved', 'back', 'step3 u1', 'refresh']);
  });
  it('an academy joined here is read again on the way back, by either button', async () => {
    await draw(); await run(() => seen.props.link.onLinked('Sunrise')); await run(() => seen.props.onBack());
    expect(seen.calls).toEqual(['back', 'step3 u1', 'refresh']);
    seen.calls.length = 0; await run(() => seen.props.onNext()); expect(seen.calls).toEqual(['back', 'step3 u1', 'refresh']);
  });
  it('an owner with no display name is not shown a name field that cannot be typed in', async () => {
    seen.coach = ''; await draw(); expect(seen.props.v.owner.trim()).not.toBe('');
  });
  it('leaves the notices to the app, so none is drawn twice', async () => { await draw(); expect(seen.props.noToast).toBe(true); });
});
