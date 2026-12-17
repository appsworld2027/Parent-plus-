// FB16 UX review: the device-state greeting flag (web localStorage, native secure store, failure falls back to first visit).
import { beforeEach, describe, expect, it, vi } from 'vitest';
const env = vi.hoisted(() => ({ os: 'web' as 'web' | 'ios', local: new Map<string, string>(), device: new Map<string, string>(), failLocal: false }));
vi.mock('react-native', () => ({ Platform: { get OS() { return env.os; } } }));
vi.mock('../src/deviceStorage', () => ({ deviceStorage: { getItem: async (k: string) => env.device.get(k) ?? null, setItem: async (k: string, v: string) => { env.device.set(k, v); }, removeItem: async () => {} } }));
vi.hoisted(() => { (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => { if ((globalThis as { __fail?: boolean }).__fail) throw new Error('blocked'); return (globalThis as { __ls?: Map<string, string> }).__ls?.get(k) ?? null; }, setItem: (k: string, v: string) => { (globalThis as { __ls?: Map<string, string> }).__ls?.set(k, v); } }; (globalThis as { __ls?: Map<string, string> }).__ls = new Map(); });
import { readVisit, markVisited, VISIT_KEY } from '../src/auth/visit';
beforeEach(() => { (globalThis as { __ls?: Map<string, string> }).__ls!.clear(); (globalThis as { __fail?: boolean }).__fail = false; env.device.clear(); env.os = 'web'; });
describe('visit flag', () => {
  it('a new device is a first visit; after markVisited it is returning (web uses localStorage)', async () => {
    expect(await readVisit()).toBe('first'); await markVisited(); expect(await readVisit()).toBe('returning');
    expect((globalThis as { __ls?: Map<string, string> }).__ls!.get(VISIT_KEY)).toBe('1'); expect(env.device.size).toBe(0);
  });
  it('native uses the secure device store, not localStorage', async () => {
    env.os = 'ios'; expect(await readVisit()).toBe('first'); await markVisited(); expect(env.device.get(VISIT_KEY)).toBe('1'); expect(await readVisit()).toBe('returning');
    expect((globalThis as { __ls?: Map<string, string> }).__ls!.size).toBe(0);
  });
  it('blocked storage never claims "welcome back" and never throws', async () => {
    (globalThis as { __fail?: boolean }).__fail = true; expect(await readVisit()).toBe('first'); await expect(markVisited()).resolves.toBeUndefined();
  });
});
