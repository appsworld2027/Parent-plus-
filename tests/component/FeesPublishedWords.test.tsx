// @vitest-environment happy-dom
// QA-DEF-13359 (review P267): wording published while the fee records are open starts no second read, not even a new title of a message. Fictional data.
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
const read = vi.hoisted(() => vi.fn(async () => ({ students: [], batches: [], enrolments: [] })));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('expo-crypto', () => ({ randomUUID: () => 'new-uuid' }));
vi.mock('../../src/deviceStorage', () => ({ deviceStorage: { getItem: async () => null, setItem: async () => {}, removeItem: async () => {} } }));
vi.mock('../../src/fees/service', async () => ({ ...(await vi.importActual<object>('../../src/fees/service')), loadFeeContext: read, allMonthInvoices: async () => [], loadOverdueInvoices: async () => [], loadOpenDisputes: async () => ({ ids: [], available: true }) }));
import { useFeeRecords } from '../../src/fees/FeesScreen';
import { parseRelease } from '../../src/library';
import { FeedbackProvider } from '../../src/ui/ActionFeedback';
import { LookProvider, NOBODY } from '../../src/ui/v6/look';
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it('reads the fees once', async () => {
  const still = () => undefined, saved = {}, academy = { id: 'a', timezone: 'Asia/Kolkata', name: 'Fictional Academy' };
  function Records() { useFeeRecords({ academy, owner: 'o', onDirtyChange: still, onBusyChange: still, onViewChange: still }); return null; }
  const root = createRoot(document.body.appendChild(document.createElement('div')));
  const show = async (copy: Record<string, string> | null) => { await act(async () => { root.render(<FeedbackProvider><LookProvider coach={NOBODY} saved={saved} change={still} release={copy && parseRelease({ version: 2, copy })}><Records /></LookProvider></FeedbackProvider>); }); for (let i = 0; i < 12; i++) await act(async () => { await Promise.resolve(); }); };
  await show(null); expect(read).toHaveBeenCalledTimes(1);
  await show({ 'app|feerecords.need-attention': 'Look at this', 'app|feerecords.saved-title': 'Kept', 'app|feerecords.fees-not-loaded': 'No fees now.' }); expect(read).toHaveBeenCalledTimes(1);
  await act(async () => { root.unmount(); });
});
