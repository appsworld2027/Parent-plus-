// @vitest-environment happy-dom
// QA-DEF-14976, in Settings: the old password chosen as the new one is said so, and not as a lost connection. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const api = vi.hoisted(() => ({ signInWithPassword: vi.fn(async () => ({ error: null })), updateUser: vi.fn(async () => ({ error: { status: 422, code: 'same_password' } })), signOut: vi.fn(async () => ({ error: null })) }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'coach-1', email: 'coach@example.test' } }, logout: async () => null }), safeAuthFailure: (_c: string, m: string) => m }));
vi.mock('../../src/auth/client', () => ({ supabase: { auth: api } }));
vi.mock('../../src/classes/localDrafts', () => ({ attendanceDrafts: { read: async () => null } }));
vi.mock('../../src/observations/localDrafts', () => ({ observationDrafts: { read: async () => null } }));
import { useAccountSettings } from '../../src/auth/AccountSettings';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { AUTH_COPY } from '../../src/auth/flows';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root, form: ReturnType<typeof useAccountSettings>;
function Probe() { form = useAccountSettings(); return null; }
beforeEach(async () => { host = document.createElement('div'); root = createRoot(host); await act(async () => { root.render(<FeedbackProvider><Probe /></FeedbackProvider>); }); });
afterEach(() => { act(() => root.unmount()); });
it('the old password again is said so', async () => {
  await act(async () => { form.setCurrent('eight888'); form.setNext('eight888'); form.setAgain('eight888'); });
  await act(async () => { await form.save(); });
  expect(api.updateUser).toHaveBeenCalledTimes(1); expect(form.failure).toBe('This is your old password. Choose another one.'); expect(form.failure).not.toBe(AUTH_COPY.M11);
});
