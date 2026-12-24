// @vitest-environment happy-dom
// A profile sent again while a founder was deciding: the refusal is said, and stays after the queue is read again. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { (globalThis as { __DEV__?: boolean }).__DEV__ = false; });
vi.mock('../../src/auth/client', () => ({ supabase: null }));
const svc = vi.hoisted(() => ({ decide: vi.fn(), loadProfile: vi.fn(), loadReviewQueue: vi.fn(), loadVerifiedProviders: vi.fn(), pickDocument: vi.fn(), saveProfile: vi.fn(), signedDocumentUrl: vi.fn(), submitProfile: vi.fn(), uploadDocument: vi.fn() }));
vi.mock('../../src/provider/service', () => svc);
import { ProviderProfileScreen } from '../../src/provider/ProviderProfileScreen';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let host: HTMLDivElement, root: Root; const settle = async () => { for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
beforeEach(async () => {
  vi.resetAllMocks(); svc.loadProfile.mockResolvedValue({ is_admin: true, status: 'draft', documents: [] }); svc.loadVerifiedProviders.mockResolvedValue([]);
  svc.loadReviewQueue.mockResolvedValue([{ user_id: 'u1', name: 'Fictional Coach', phone: '0000000000', bio: 'Fictional', sports: ['Clay'], experience: 3, submitted_at: null, documents: [] }]);
  host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); await act(async () => { root.render(<FeedbackProvider><ProviderProfileScreen /></FeedbackProvider>); }); await settle();
});
afterEach(() => { act(() => root.unmount()); host.remove(); });
for (const [code, words] of [['P0409', 'This profile was resubmitted.'], ['40001', 'This profile was resubmitted.'], ['XX000', 'The decision was not saved.']]) it(`${code}: ${words}`, async () => {
  svc.decide.mockRejectedValue(Object.assign(new Error('x'), { code })); await act(async () => { (host.querySelector('[aria-label="Approve"]') as HTMLElement).click(); }); await settle();
  expect(host.textContent).toContain(words); expect(svc.loadReviewQueue).toHaveBeenCalledTimes(2);
});
