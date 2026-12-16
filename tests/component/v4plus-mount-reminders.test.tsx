// @vitest-environment happy-dom
// 15.07 mount: "Reminders" (prototype `notifications` screen, opt-in). Behind the shared personalisedSpace flag; three toggles, all off at first,
// each tap saved on this device; a failed save says so and leaves the toggle where it was. Fictional data only.
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
vi.mock('../../src/auth/client', () => ({ supabase: null }));
import { SpaceFlagProvider } from '../../src/space/mount';
import { RemindersHost, SpaceRemindersEntry } from '../../src/space/mount/RemindersMount';
import type { ReminderSyncClient } from '../../src/classes/coachReminderSync';
import { remindersKey, type ReminderKV } from '../../src/classes/coachReminders';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
let root: Root, host: HTMLElement;
const tick = async () => { for (let i = 0; i < 8; i++) await act(async () => { await new Promise(r => setTimeout(r, 0)); }); };
const text = () => host.textContent ?? '';
const byLabel = (l: string) => host.querySelector(`[aria-label="${l}"]`) as HTMLElement | null;
const flag = (on: boolean) => ({
  from: () => { const b: Record<string, unknown> = {}; b.select = () => b; b.eq = () => b; b.maybeSingle = () => Promise.resolve({ data: { display_name: '', avatar: {}, theme_key: null, coach_type: null, prefs: on ? { space: true } : {} }, error: null }); return b; },
  rpc: async () => ({ data: null, error: null }),
});
const mem = (failWrite = false): ReminderKV & { data: Record<string, string> } => {
  const data: Record<string, string> = {};
  return { data, getItem: async k => data[k] ?? null, setItem: async (k, v) => { if (failWrite) throw new Error('x'); data[k] = v; }, removeItem: async k => { delete data[k]; } };
};
const render = async (el: React.ReactElement) => { await act(async () => { root.render(el); }); await tick(); };
beforeEach(() => { delete process.env.EXPO_PUBLIC_PERSONALISED_SPACE; document.body.innerHTML = ''; host = document.createElement('div'); document.body.appendChild(host); root = createRoot(host); });
afterEach(async () => { await act(async () => { root.unmount(); }); });

describe('reminders entry', () => {
  it('on by default: the card opens the screen; the kill switch hides it', async () => {
    const onOpen = vi.fn();
    await render(<SpaceFlagProvider client={flag(true)} userId="coach-a"><SpaceRemindersEntry onOpen={onOpen} /></SpaceFlagProvider>);
    expect(text()).toContain('Reminders');
    await act(async () => { byLabel('Reminders')!.click(); }); expect(onOpen).toHaveBeenCalled();
    expect(text()).toContain('Reminders'); // no per-coach opt-in: a coach with prefs {} sees it too
    process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off';
    await act(async () => { root.render(<SpaceFlagProvider client={flag(true)} userId="coach-a"><SpaceRemindersEntry onOpen={onOpen} /></SpaceFlagProvider>); }); await tick();
    expect(text()).toBe('');
  });
});
describe('reminders screen', () => {
  const screen = (kv: ReminderKV, on = true) => <SpaceFlagProvider client={flag(on)} userId="coach-a"><RemindersHost kv={kv} academy="a1" /></SpaceFlagProvider>;
  it('three toggles, all off; the screen says no child details are ever included', async () => {
    await render(screen(mem()));
    for (const l of ['30 minutes before class', 'End-of-day feedback', 'Holiday on a class day']) expect(byLabel(l)?.getAttribute('aria-checked')).toBe('false');
    expect(text()).toContain('never include a child');
  });
  it('a tap turns one on and saves it on this device', async () => {
    const kv = mem(); await render(screen(kv));
    await act(async () => { byLabel('End-of-day feedback')!.click(); }); await tick();
    expect(byLabel('End-of-day feedback')?.getAttribute('aria-checked')).toBe('true');
    expect(JSON.parse(kv.data[remindersKey('a1')])).toEqual({ beforeClass: false, endOfDay: true, holiday: false });
  });
  it('a failed save is announced and the toggle stays off', async () => {
    await render(screen(mem(true)));
    await act(async () => { byLabel('Holiday on a class day')!.click(); }); await tick();
    expect(host.querySelector('[role="alert"]')?.textContent).toContain('Could not save');
    expect(byLabel('Holiday on a class day')?.getAttribute('aria-checked')).toBe('false');
  });
  it('flag off renders nothing', async () => { process.env.EXPO_PUBLIC_PERSONALISED_SPACE = 'off'; await render(screen(mem(), false)); expect(text()).toBe(''); });
});
describe('reminders screen server sync (15.07)', () => {
  const sync = (rpc: (fn: string, a: unknown) => Promise<{ error: unknown }>, row: unknown = null): ReminderSyncClient => ({ rpc, from: () => ({ select: () => ({ maybeSingle: () => Promise.resolve({ data: row, error: null }) }) }) });
  const screen = (kv: ReminderKV, c: ReminderSyncClient | null) => <SpaceFlagProvider client={flag(true)} userId="coach-a"><RemindersHost kv={kv} academy="a1" syncClient={c} /></SpaceFlagProvider>;
  it('a tap calls coach_reminder_prefs_save with the three booleans only', async () => {
    const rpc = vi.fn(async () => ({ error: null })); await render(screen(mem(), sync(rpc)));
    await act(async () => { byLabel('30 minutes before class')!.click(); }); await tick();
    expect(rpc).toHaveBeenCalledWith('coach_reminder_prefs_save', { b: true, e: false, h: false });
  });
  it('a server failure never breaks the screen: the toggle stays on and a calm note shows', async () => {
    const rpc = vi.fn(async () => ({ error: { message: 'offline' } })); const kv = mem(); await render(screen(kv, sync(rpc)));
    await act(async () => { byLabel('End-of-day feedback')!.click(); }); await tick();
    expect(byLabel('End-of-day feedback')?.getAttribute('aria-checked')).toBe('true');
    expect(text()).toContain('Reminder choices are saved on this device; they will reach the server when you are back online.');
  });
  it('first load: device has a choice and the server has none -> pushed once', async () => {
    const kv = mem(); kv.data[remindersKey('a1')] = JSON.stringify({ beforeClass: false, endOfDay: false, holiday: true });
    const rpc = vi.fn(async () => ({ error: null })); await render(screen(kv, sync(rpc)));
    expect(rpc).toHaveBeenCalledWith('coach_reminder_prefs_save', { b: false, e: false, h: true });
  });
  it('no sync client: toggles still work on the device', async () => {
    const kv = mem(); await render(screen(kv, null));
    await act(async () => { byLabel('Holiday on a class day')!.click(); }); await tick();
    expect(byLabel('Holiday on a class day')?.getAttribute('aria-checked')).toBe('true');
  });
});
