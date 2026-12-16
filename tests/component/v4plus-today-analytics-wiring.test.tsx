// @vitest-environment happy-dom
// 16.11 call sites, screen level: SpaceTodayTop (flag-gated) writes only the closed product_events row keys, writes nothing when the
// flag is off, and a missing product_events table (candidate not applied yet) never affects Today (fail closed, no throw).
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import type { ContextInput } from '../../src/experience';
import { derivePersona } from '../../src/persona';
import { SpaceFlagProvider, SpaceTodayTop } from '../../src/space/mount';
import { ananya, NOW, TZ } from '../v4plus/fixtures';

(globalThis as any).IS_REACT_ACT_ENVIRONMENT = true;
const UID = '123e4567-e89b-42d3-a456-426614174000';
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await Promise.resolve(); }); };
const input = (): ContextInput => ({
  coachId: 'coach-ananya', persona: derivePersona({ profileName: ananya.name, batches: ananya.batches, overrides: { avatar: { style: 'female', prop: 'brush' } } }),
  now: NOW, timezone: TZ, batches: ananya.batches, sessions: ananya.sessions, holidays: [], studentCount: 4,
  behaviour: { opened: [], dismissed: [], ideas: [] }, operational: [], page: 'draft',
});
const fake = (error: { message?: string } | null = null) => {
  const rows: Record<string, unknown>[] = [];
  const client = { from: (_t: 'product_events') => ({ insert: async (r: unknown[]) => { rows.push(...(r as Record<string, unknown>[])); return { error }; } }) };
  return { client, rows };
};
const mount = async (client: ReturnType<typeof fake>['client'] | undefined) => {
  await act(async () => { root.render(<SpaceFlagProvider client={null} userId={null}><SpaceTodayTop load={async () => input()} onAction={() => {}} onUrgent={() => {}} analytics={client ? { client, userId: UID } : undefined} /></SpaceFlagProvider>); });
  await tick();
};
beforeEach(() => { vi.useFakeTimers(); document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); vi.useRealTimers(); delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; });

describe('16.11 Today analytics wiring (SpaceTodayTop)', () => {
  it('flag on: today_opened and card_shown rows carry exactly user_id, event, pack, card', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on';
    const { client, rows } = fake();
    await mount(client);
    await act(async () => { root.unmount(); }); root = createRoot(host);   // unmount flushes the queue
    await tick();
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.some(r => r.event === 'today_opened')).toBe(true);
    expect(rows.some(r => r.event === 'card_shown' && typeof r.card === 'string')).toBe(true);
    for (const r of rows) expect(Object.keys(r).sort()).toEqual(['card', 'event', 'pack', 'user_id']);
    expect(rows.every(r => r.user_id === UID)).toBe(true);
  });
  it('flag off: nothing is tracked and nothing is drawn', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    const { client, rows } = fake();
    await mount(client);
    await act(async () => { root.unmount(); }); root = createRoot(host);
    await tick();
    expect(rows).toHaveLength(0);
    expect(host.innerHTML).toBe('');
  });
  it('product_events table missing (insert error): Today still renders, nothing thrown', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on';
    const { client } = fake({ message: 'relation "public.product_events" does not exist' });
    await mount(client);
    expect(host.textContent).toContain('Hi Ananya');
    await expect(act(async () => { root.unmount(); })).resolves.not.toThrow();
    root = createRoot(host);
  });
  it('no analytics client: Today renders and tracks nothing', async () => {
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'on';
    await mount(undefined);
    expect(host.textContent).toContain('Hi Ananya');
  });
});
