// @vitest-environment happy-dom
// FB18 B: after the coach saves "Personalize" (persona prefs.profileSaved === true, written by the profile screen) home shows a
// pencil instead of the button for good. Reading side only; any unreadable value counts as "not saved". Fictional data.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { loadPersonalInput, PersonalSpaceTop, type PersonalDeps } from '../../src/today/TodayTop';
import { ananya, NOW } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
beforeEach(() => { document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });
const academy = { id: 'academy-fictional', timezone: 'Asia/Kolkata', role: 'owner' as const };
const deps = (prefs: Record<string, unknown> | null): PersonalDeps => ({
  roster: async () => ({ batches: ananya.batches, students: [{ archived_at: null }] }), sessions: async () => ananya.sessions,
  ...(prefs ? { persona: async () => ({ persona: null, declaredCoachType: null, prefs }) } : {}),
});
const load = (prefs: Record<string, unknown> | null) => loadPersonalInput({ academy, coachName: 'Ananya Rao', now: NOW, heldUpdates: 0, overdueFees: 0 }, deps(prefs));
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const mount = async (prefs: Record<string, unknown> | null) => {
  await act(async () => { root.render(<PersonalSpaceTop enabled load={() => load(prefs)} onAction={() => {}} onUrgent={() => {}} settings={() => <i>settings</i>} />); }); await tick();
};
describe('profileSaved', () => {
  it('is read from the stored prefs; absent, false or a non-boolean is not saved', async () => {
    expect((await load({ profileSaved: true })).profileSaved).toBe(true);
    for (const p of [{}, { profileSaved: false }, { profileSaved: 'yes' }, null]) expect((await load(p as never)).profileSaved).toBeFalsy();
  });
  it('FB19 C13 not saved: the "Personalize" button is inside the hero and the Edit button sits under the photo', async () => {
    await mount({});
    expect(host.querySelector('[aria-label="Personalize"]')).not.toBeNull();
    expect(host.querySelector('[data-testid="edit-profile"]')).not.toBeNull();
  });
  it('FB19 C13 saved: Personalize is gone for good, the Edit button stays and opens the same settings screen', async () => {
    await mount({ profileSaved: true });
    expect(host.querySelector('[aria-label="Personalize"]')).toBeNull();
    await act(async () => { (host.querySelector('[data-testid="edit-profile"]') as HTMLElement).click(); }); await tick();
    expect(host.textContent).toContain('settings');
  });
});
