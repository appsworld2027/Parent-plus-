// @vitest-environment happy-dom
// ONB-R17: the app version lives in Settings, About (with the Support link), not on product screens.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null, authRedirect: () => 'https://example.test/' }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { email: 'a@example.test' } }, logout: async () => '' }), safeAuthFailure: (_c: string, m: string) => m }));
import { AccountSettings } from '../../src/auth/AccountSettings';
import { diagnosticBuild } from '../../src/version';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
describe('Settings, About', () => {
  it('shows the version and a Support mailto link', async () => {
    const host = document.createElement('div'); document.body.appendChild(host); const root = createRoot(host);
    await act(async () => { root.render(<AccountSettings onBack={() => {}} />); });
    expect(host.querySelector('[data-testid="about-version"]')?.textContent).toContain(diagnosticBuild);
    expect((host.querySelector('[data-testid="support-link"]') as HTMLElement).getAttribute('href')).toMatch(/^mailto:Spngmm@gmail\.com\?/);
    act(() => root.unmount());
  });
});
