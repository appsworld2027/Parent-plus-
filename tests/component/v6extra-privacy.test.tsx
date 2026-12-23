// @vitest-environment happy-dom
// V6-XSC-38 Change password and Sign out of all devices in the V6 look: the earlier page's rules. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const api = vi.hoisted(() => ({ signInWithPassword: vi.fn(), updateUser: vi.fn(), signOut: vi.fn() }));
const logout = vi.hoisted(() => vi.fn());
vi.mock('../../src/auth/client', () => ({ supabase: { auth: api } }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1', email: 'coach@example.test' } }, logout }), safeAuthFailure: (_c: string, m: string) => m }));
import { Privacy } from '../../src/v6/extra/Privacy';
import { AUTH_COPY } from '../../src/auth/flows';
(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement; const back = vi.fn();
const tick = async () => { for (let i = 0; i < 10; i++) await act(async () => { await Promise.resolve(); }); };
const el = (l: string) => document.querySelector(`[aria-label="${l}"]`) as HTMLInputElement | null, text = () => document.body.textContent ?? '';
const click = async (l: string) => { await act(async () => { el(l)!.click(); }); await tick(); };
const fill = async (...v: string[]) => { for (const [i, l] of ['Current password', 'New password', 'Confirm password'].entries()) await act(async () => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el(l), v[i]); el(l)!.dispatchEvent(new Event('input', { bubbles: true })); }); };
beforeEach(async () => { for (const f of [...Object.values(api), logout, back]) f.mockReset(); api.signInWithPassword.mockResolvedValue({ error: null }); api.updateUser.mockResolvedValue({ error: null }); api.signOut.mockResolvedValue({ error: null }); logout.mockResolvedValue(null);
  vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: () => {}, removeEventListener: () => {} })); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host);
  await act(async () => { root.render(<Privacy onBack={back}><i>DATA</i></Privacy>); }); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.unstubAllGlobals(); });

it('the current password is asked for and proved before anything changes', async () => {
  await click('Save password'); expect(text()).toContain('Enter your password.'); expect(api.signInWithPassword).not.toHaveBeenCalled();
  await fill('old-secret', 'new-secret', 'other'); await click('Save password'); expect(document.querySelector('[role=alert]')).toBeTruthy(); expect(api.signInWithPassword).not.toHaveBeenCalled();
  api.signInWithPassword.mockResolvedValue({ error: { code: 'invalid_credentials' } }); await fill('wrong', 'new-secret', 'new-secret'); await click('Save password');
  expect(text()).toContain('Your current password was not accepted. Nothing was changed.'); expect(api.updateUser).not.toHaveBeenCalled();
});
it('a new password is saved, the other devices are signed out and the fields are emptied', async () => {
  await fill('old-secret', 'new-secret', 'new-secret'); await click('Save password');
  expect(api.updateUser).toHaveBeenCalledWith({ password: 'new-secret' }); expect(api.signOut).toHaveBeenCalledWith({ scope: 'others' }); expect(text()).toContain('Your new password was saved. Other devices will need to sign in again.'); expect(el('New password')!.value).toBe('');
  for (const l of ['Current password', 'New password', 'Confirm password']) expect(el(l)!.type).toBe('password');
});
it('Sign out of all devices asks first, and a failure is said', async () => {
  await click('Sign out of all devices'); expect(text()).toContain(AUTH_COPY.M19.split('? ')[1]); expect(logout).not.toHaveBeenCalled(); await click('Cancel'); expect(logout).not.toHaveBeenCalled();
  logout.mockResolvedValue('Could not sign out.'); await click('Sign out of all devices'); await click('Sign out everywhere'); expect(logout.mock.calls).toEqual([[{ everywhere: true }]]); expect(text()).toContain('Could not sign out.');
});
it('keeps the data cards, the version and the way back', async () => {
  expect(text()).toContain('DATA'); expect(text()).toMatch(/Coach Plus version \S+/); await click('Back to Settings and account'); expect(back).toHaveBeenCalledTimes(1);
});
it('a new password needs at least 8 characters, as at sign-up; the shorter one a coach has now is still accepted as the current one', async () => {
  expect(text()).toContain('At least 8 characters.'); await fill('sixsix', 'seven77', 'seven77'); await click('Save password');
  expect(text()).toContain('Choose a password with at least 8 characters.'); expect(api.signInWithPassword).not.toHaveBeenCalled();
  await fill('sixsix', 'eight888', 'eight888'); await click('Save password'); expect(api.signInWithPassword).toHaveBeenCalledWith({ email: 'coach@example.test', password: 'sixsix' }); expect(api.updateUser).toHaveBeenCalledWith({ password: 'eight888' });
});
