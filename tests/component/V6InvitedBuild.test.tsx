// @vitest-environment happy-dom
// The building screen for an invited coach counts what the database holds for them, on any device (review P267 on #776).
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

const seen = vi.hoisted(() => ({ jobs: null as any }));
vi.mock('../../src/auth/AuthProvider', () => ({ useAuth: () => ({ session: { user: { id: 'u1' } }, academy: { id: 'a1', role: 'coach', timezone: 'Asia/Kolkata' } }) }));
vi.mock('../../src/auth/client', () => ({ supabase: null }));
vi.mock('../../src/v6/shell/Frame', () => ({ Page: ({ children }: any) => children, FullScreen: ({ children }: any) => children }));
vi.mock('../../src/ui/v6/states', () => ({ ErrorCard: () => null, Loading: () => null }));
vi.mock('../../src/v6/shell/context', () => ({ useShell: () => ({ params: {}, replace: () => {}, tab: () => {} }) }));
vi.mock('../../src/ui/v6/look', () => ({ useLook: () => ({ t: (k: string) => k, c: {}, coach: { home: 'drawing' }, lib: {} }), LookPreview: ({ children }: any) => children }));
vi.mock('../../src/ui/v6/kit', () => ({ Btn: () => null, T: () => null, Stage: ({ children }: any) => children }));
vi.mock('../../src/v6/shell/V6Look', () => ({ coachFrom: () => ({ subject: 'drawing', home: 'drawing', name: 'Ananya' }) }));
vi.mock('../../src/v6/week/store', () => ({ together: () => [], useCoach: () => ({ coach: { name: 'Ananya', expertise: [], gender: '' }, failed: false }), useKeptWeek: () => true, useWeekStore: () => ({ week: [], making: [], saved: [] }), setFacts: () => {}, setWeek: () => {} }));
vi.mock('../../src/v6/week/kept', () => ({ keptWeek: async () => [] }));
vi.mock('../../src/v6/week/service', () => ({ ensurePage: vi.fn(), liveSaveDeps: () => ({
  batches: async () => [{ id: 'b1' }],
  sessionsFrom: async () => [
    { id: 's1', batch_id: 'b1', starts_at: new Date(Date.now() + 86_400_000).toISOString(), status: 'scheduled' },
    { id: 's2', batch_id: 'b1', starts_at: new Date(Date.now() + 2 * 86_400_000).toISOString(), status: 'cancelled' },
  ],
}) }));
vi.mock('../../src/staff/staffBatches', () => ({ batchNames: async (_a: string, read: () => Promise<unknown>) => read() }));
vi.mock('../../src/v6/week/BuildScreen', () => ({ BuildScreen: ({ jobs }: any) => { seen.jobs = jobs; return null; } }));
// The lane's other screens and services are not under test.
vi.mock('../../src/v6/week/ScheduleScreen', () => ({ ScheduleScreen: () => null }));
vi.mock('../../src/v6/week/ReviewScreen', () => ({ ReviewScreen: () => null }));
vi.mock('../../src/v6/week/PageReadyScreen', () => ({ PageReadyScreen: () => null }));
vi.mock('../../src/v6/week/save', () => ({ saveWeek: vi.fn() }));
vi.mock('../../src/onboarding/homeGate', () => ({ setOnboardingStep: vi.fn(), checkHomeGate: vi.fn() }));
vi.mock('../../src/onboarding/HomeGateMount', () => ({ liveGateDeps: vi.fn() }));
vi.mock('../../src/curriculum', async original => ({ ...await original<object>(), PACK_LOADERS: {} }));

import { lane } from '../../src/v6/week/screens';

afterEach(() => { seen.jobs = null; });
describe('the building screen for a coach who joined an academy', () => {
  it('counts their classes and this week\'s sessions from the database, without cancelled ones, and drafts no page', async () => {
    const host = document.createElement('div'), root = createRoot(host), Build = lane.screens.build!;
    await act(async () => { root.render(<Build params={{}} />); });
    expect(seen.jobs.page).toBeUndefined();
    expect(await seen.jobs.week()).toEqual({ classes: 1, sessions: 1, failed: 0, error: null });
    act(() => root.unmount());
  });
});
