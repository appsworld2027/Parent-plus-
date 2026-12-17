// @vitest-environment happy-dom
// L13: the personalised Today top (L1, W2.3) follows the shared personalisedSpace flag, so a coach turned on only through
// coach_persona.prefs.space (env unset, as for the founder's seeded test coaches) sees it. Flag off: nothing loads or renders.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import type { ContextInput } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { SpaceFlagProvider, SpaceTodayTop } from '../../src/space/mount';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const input = (): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches }),
  now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 4,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft',
});
const client = (prefs: Record<string, unknown>) => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => b;
    b.then = (res: (r: unknown) => unknown) => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs }, error: null }).then(res); return b; },
  rpc: async () => ({ data: null, error: null }),
});
async function mount(prefs: Record<string, unknown>, load = vi.fn(async () => input())) {
  await act(async () => { root.render(<SpaceFlagProvider client={client(prefs)} userId="coach-ananya-fictional"><SpaceTodayTop load={load} onAction={() => {}} onUrgent={() => {}} /></SpaceFlagProvider>); });
  await tick();
  return load;
}
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); host.remove(); });

describe('SpaceTodayTop follows the shared flag', () => {
  it('prefs-only coach (env unset, prefs.space = true) sees the personalised Today top', async () => {
    const load = await mount({ space: true });
    expect(load).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain('Hi Ananya.');
  });
  it('flag off (no prefs.space): nothing loads or renders', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    const load = await mount({});
    expect(load).not.toHaveBeenCalled();
    expect(host.innerHTML).toBe('');
  });
});
