// @vitest-environment happy-dom
// The error card gives advice about the connection only when the phone has none (QA-DEF-13507).
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, expect, it, vi } from 'vitest';
import { ErrorCard } from '../../src/ui/v6/states';

afterEach(() => vi.restoreAllMocks());
it.each([[true, 'Please try again in a moment.'], [false, 'Check your connection and try again.']])('online: %s', async (online, says) => {
  vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(online);
  const host = document.createElement('div'), root = createRoot(host); await act(async () => { root.render(<ErrorCard part onRetry={() => undefined} />); });
  expect(host.textContent).toContain(`Your work is safe. ${says}`); await act(async () => { root.unmount(); });
});
