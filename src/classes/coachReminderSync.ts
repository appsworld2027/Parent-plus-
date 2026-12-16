// V4+ 15.07 client sync: the Settings reminder toggles are kept on the device (coachReminders.ts); this copies the three booleans to the server opt-in
// (RPC coach_reminder_prefs_save, candidate 202612160400) so the scheduled push can find the coach. Fail closed: no client, a read/write error or a thrown
// client means nothing is sent as a success claim; nothing ever throws into the UI. A failed save is retried once, then queued (a flag on this device) and
// flushed on the next load. The payload is exactly three booleans: no child, family, class or batch content (AGENTS A8). Lead time is fixed at 30 min server-side.
import { loadReminders, remindersKey, type CoachReminders, type ReminderKV } from './coachReminders';

export type ReminderSyncClient = {
  rpc: (fn: string, args: Record<string, unknown>) => PromiseLike<{ error: unknown }>;
  from: (table: string) => { select: (cols: string) => { maybeSingle: () => PromiseLike<{ data: unknown; error: unknown }> } };
};
export type SyncResult = { ok: true } | { ok: false; error: string };
export const pendingKey = (academy: string) => `coachreminders:syncpending:v1:${academy}`;
const FAIL: SyncResult = { ok: false, error: 'Reminder choices are saved on this device; they will reach the server when you are back online.' };

async function callOnce(client: ReminderSyncClient, r: CoachReminders): Promise<boolean> {
  try { const res = await client.rpc('coach_reminder_prefs_save', { b: r.beforeClass, e: r.endOfDay, h: r.holiday }); return !res.error; } catch { return false; }
}
async function setPending(kv: ReminderKV, academy: string, on: boolean) {
  try { if (on) await kv.setItem(pendingKey(academy), '1'); else await kv.removeItem(pendingKey(academy)); } catch { /* fail closed: nothing to report */ }
}
export async function syncReminderPrefs(client: ReminderSyncClient | null | undefined, kv: ReminderKV, academy: string, r: CoachReminders): Promise<SyncResult> {
  try {
    if (client && (await callOnce(client, r) || await callOnce(client, r))) { await setPending(kv, academy, false); return { ok: true }; }
  } catch { /* fall through */ }
  await setPending(kv, academy, true);
  return FAIL;
}
export async function flushPendingReminderSync(client: ReminderSyncClient | null | undefined, kv: ReminderKV, academy: string): Promise<SyncResult> {
  try {
    if ((await kv.getItem(pendingKey(academy))) !== '1') return { ok: true };
    return await syncReminderPrefs(client, kv, academy, await loadReminders(kv, academy));
  } catch { return FAIL; }
}
// First load: the device has at least one reminder on but the server has no row yet -> push once. A server read error is not "no row": do nothing.
export async function syncReminderPrefsOnLoad(client: ReminderSyncClient | null | undefined, kv: ReminderKV, academy: string): Promise<void> {
  try {
    if (!client) return;
    if ((await kv.getItem(pendingKey(academy))) === '1') { await flushPendingReminderSync(client, kv, academy); return; }
    if (!(await kv.getItem(remindersKey(academy)))) return;
    const local = await loadReminders(kv, academy);
    if (!(local.beforeClass || local.endOfDay || local.holiday)) return;
    const server = await client.from('coach_reminder_prefs').select('before_class,end_of_day,holiday').maybeSingle();
    if (server.error || server.data) return;
    await syncReminderPrefs(client, kv, academy, local);
  } catch { /* never throws into the UI */ }
}
