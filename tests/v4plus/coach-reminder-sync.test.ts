// 15.07 client sync: device reminder choices -> coach_reminder_prefs_save. Fail closed, never throws, retry once then queue, boolean-only payload. Fictional data only.
import { describe, expect, it, vi } from 'vitest';
import { remindersKey, type ReminderKV } from '../../src/classes/coachReminders';
import type { ReminderSyncClient } from '../../src/classes/coachReminderSync';
import { flushPendingReminderSync, syncReminderPrefs, syncReminderPrefsOnLoad, pendingKey } from '../../src/classes/coachReminderSync';

const mem = (init: Record<string, string> = {}, failWrite = false): ReminderKV & { data: Record<string, string> } => {
  const data = { ...init };
  return { data, getItem: async k => data[k] ?? null, setItem: async (k, v) => { if (failWrite) throw new Error('x'); data[k] = v; }, removeItem: async k => { delete data[k]; } };
};
const on = { beforeClass: true, endOfDay: false, holiday: true };
const client = (rpc: (fn: string, a: unknown) => Promise<{ error: unknown }>, row: unknown = null, readError: unknown = null): ReminderSyncClient => ({
  rpc, from: () => ({ select: () => ({ maybeSingle: () => Promise.resolve({ data: row, error: readError }) }) }),
});

describe('syncReminderPrefs', () => {
  it('calls the RPC with only three booleans (no child or family content)', async () => {
    const rpc = vi.fn(async (_f: string, _a: unknown) => ({ error: null }));
    const r = await syncReminderPrefs(client(rpc), mem(), 'a1', on);
    expect(r).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith('coach_reminder_prefs_save', { b: true, e: false, h: true });
    expect(Object.keys(rpc.mock.calls[0][1] as object).sort()).toEqual(['b', 'e', 'h']);
  });
  it('retries once on failure, then succeeds without queueing', async () => {
    const rpc = vi.fn<(f: string, a: unknown) => Promise<{ error: unknown }>>().mockResolvedValueOnce({ error: { message: 'offline' } }).mockResolvedValueOnce({ error: null });
    const kv = mem();
    expect(await syncReminderPrefs(client(rpc), kv, 'a1', on)).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledTimes(2); expect(kv.data[pendingKey('a1')]).toBeUndefined();
  });
  it('two failures queue the sync for later and never throw', async () => {
    const rpc = vi.fn(async (_f: string, _a: unknown): Promise<{ error: unknown }> => { throw new Error('network'); });
    const kv = mem();
    const r = await syncReminderPrefs(client(rpc), kv, 'a1', on);
    expect(r.ok).toBe(false); expect(rpc).toHaveBeenCalledTimes(2); expect(kv.data[pendingKey('a1')]).toBe('1');
  });
  it('no client (signed out / not configured) fails closed: no call, queued, no throw', async () => {
    const kv = mem(); expect((await syncReminderPrefs(null, kv, 'a1', on)).ok).toBe(false); expect(kv.data[pendingKey('a1')]).toBe('1');
  });
  it('a broken queue store still does not throw', async () => { expect((await syncReminderPrefs(null, mem({}, true), 'a1', on)).ok).toBe(false); });
});
describe('flushPendingReminderSync', () => {
  it('sends the latest device choices once and clears the queue', async () => {
    const kv = mem({ [pendingKey('a1')]: '1', [remindersKey('a1')]: JSON.stringify({ beforeClass: false, endOfDay: true, holiday: false }) });
    const rpc = vi.fn(async (_f: string, _a: unknown) => ({ error: null }));
    expect(await flushPendingReminderSync(client(rpc), kv, 'a1')).toEqual({ ok: true });
    expect(rpc).toHaveBeenCalledWith('coach_reminder_prefs_save', { b: false, e: true, h: false });
    expect(kv.data[pendingKey('a1')]).toBeUndefined();
  });
  it('nothing queued: no call', async () => { const rpc = vi.fn(async (_f: string, _a: unknown) => ({ error: null })); await flushPendingReminderSync(client(rpc), mem(), 'a1'); expect(rpc).not.toHaveBeenCalled(); });
});
describe('syncReminderPrefsOnLoad', () => {
  const dev = { [remindersKey('a1')]: JSON.stringify(on) };
  it('device has prefs, server has none: pushes them', async () => {
    const rpc = vi.fn(async (_f: string, _a: unknown) => ({ error: null }));
    await syncReminderPrefsOnLoad(client(rpc, null), mem(dev), 'a1');
    expect(rpc).toHaveBeenCalledWith('coach_reminder_prefs_save', { b: true, e: false, h: true });
  });
  it('server already has a row: no overwrite', async () => {
    const rpc = vi.fn(async (_f: string, _a: unknown) => ({ error: null }));
    await syncReminderPrefsOnLoad(client(rpc, { before_class: false, end_of_day: false, holiday: false }), mem(dev), 'a1'); expect(rpc).not.toHaveBeenCalled();
  });
  it('server read fails: fail closed, no write', async () => {
    const rpc = vi.fn(async (_f: string, _a: unknown) => ({ error: null }));
    await syncReminderPrefsOnLoad(client(rpc, null, { message: 'x' }), mem(dev), 'a1'); expect(rpc).not.toHaveBeenCalled();
  });
  it('device has nothing (or all off): no call', async () => {
    const rpc = vi.fn(async (_f: string, _a: unknown) => ({ error: null }));
    await syncReminderPrefsOnLoad(client(rpc, null), mem(), 'a1');
    await syncReminderPrefsOnLoad(client(rpc, null), mem({ [remindersKey('a1')]: JSON.stringify({ beforeClass: false, endOfDay: false, holiday: false }) }), 'a1');
    expect(rpc).not.toHaveBeenCalled();
  });
});

describe('wiring and copy pins (QA-16)', () => {
  it('App.tsx passes the server sync client to RemindersHost (remove the prop and this fails)', async () => {
    const { readFileSync } = await import('node:fs');
    const app = readFileSync('src/earlier/EarlierApp.tsx', 'utf8');
    expect(app).toMatch(/<RemindersHost[^>]*syncClient=\{reminderSyncClient\(\)\}/);
    expect(app).toMatch(/import \{[^}]*\breminderSyncClient\b[^}]*\} from '\.\.\/space\/mount'/);
  });
  it('the calm failure note is the exact text the screen shows', async () => {
    const r = await syncReminderPrefs(null, mem(), 'a1', on);
    expect(r).toEqual({ ok: false, error: 'Reminder choices are saved on this device; they will reach the server when you are back online.' });
  });
});
