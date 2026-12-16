// @vitest-environment happy-dom
// QA-DEF-2510: the Settings page back button says "Back" (to Settings and account), not "Back to support".
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ user: { email: 'coach@example.test' }, signOut: vi.fn() }), safeAuthFailure: () => 'x' }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/classes/localDrafts', () => ({ attendanceDrafts: { read: async () => null } }));
vi.mock('../../src/observations/localDrafts', () => ({ observationDrafts: { read: async () => null } }));
vi.mock('../../src/ui/ActionFeedback', () => ({ useFeedbackMessage: () => ['', () => {}] }));
import { AccountSettings } from '../../src/auth/AccountSettings';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root;
beforeEach(() => { host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(() => { act(() => root.unmount()); host.remove(); });
describe('AccountSettings back button (QA-DEF-2510)', () => {
  it('reads "Back", is labelled for screen readers, and calls onBack', async () => {
    const back = vi.fn();
    await act(async () => { root.render(<AccountSettings onBack={back} />); });
    expect(host.textContent).not.toContain('Back to support');
    const b = host.querySelector('[aria-label="Back to Settings and account"]') as HTMLElement;
    expect(b?.textContent).toBe('Back');
    await act(async () => { b.click(); }); expect(back).toHaveBeenCalledTimes(1);
  });
});
