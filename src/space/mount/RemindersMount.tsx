// 15.07 mount: "Reminders" (V4+ prototype `notifications` screen). Opt-in toggles for the coach's own reminders, kept on this device. Both pieces
// render nothing unless the shared personalisedSpace flag is on. The reminder text (src/classes/coachReminders.ts) is shown as a notice on Today by ReminderNoticeMount.tsx; never carries a child or family detail.
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { loadReminders, saveReminders, type CoachReminders, type ReminderKV } from '../../classes/coachReminders';
import { syncReminderPrefs, syncReminderPrefsOnLoad, type ReminderSyncClient } from '../../classes/coachReminderSync';
import { Text } from '../../ui/Typography';
import { coachColors as c } from '../../ui/coachTheme';
import { useSpaceFlag } from './SpaceFlag';

export const REMINDERS_TITLE = 'Reminders';
export const REMINDERS_SUBTITLE = 'Choose which reminders you want (all off at first)';
export const TOGGLES: { key: keyof CoachReminders; label: string; hint: string }[] = [
  { key: 'beforeClass', label: '30 minutes before class', hint: 'A notice with the batch name and time' },
  { key: 'endOfDay', label: 'End-of-day feedback', hint: 'After 6 pm: classes still to mark and feedback drafts' },
  { key: 'holiday', label: 'Holiday on a class day', hint: 'When a class is on a date from your holiday list' },
];

export function SpaceRemindersEntry({ onOpen }: { onOpen: () => void }) {
  const flag = useSpaceFlag();
  if (!flag.ready || !flag.enabled) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel={REMINDERS_TITLE} onPress={onOpen} style={({ pressed }) => [s.row, pressed && { opacity: 0.75 }]}>
    <View style={s.grow}><Text style={s.title}>{REMINDERS_TITLE}</Text><Text style={s.sub}>{REMINDERS_SUBTITLE}</Text></View>
    <Text style={s.chev}>›</Text>
  </Pressable>;
}

// The engine, shared by the earlier screen below and the V6 one (src/v6/extra/Reminders.tsx). null: the feature is off, or the choices are not read yet.
// syncClient: server opt-in client (pass reminderSyncClient() from ./service at the mount site; null/omitted = device only). Sync never blocks or breaks the toggles.
export function useReminders({ kv, academy, syncClient = null }: { kv: ReminderKV; academy: string; syncClient?: ReminderSyncClient | null }) {
  const flag = useSpaceFlag();
  const [on, setOn] = useState<CoachReminders | null>(null);
  const [error, setError] = useState('');
  const [note, setNote] = useState('');
  useEffect(() => { let live = true; if (flag.enabled) { loadReminders(kv, academy).then(r => { if (live) setOn(r); }); syncReminderPrefsOnLoad(syncClient, kv, academy); } return () => { live = false; }; }, [flag.enabled, academy]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!flag.ready || !flag.enabled || !on) return null;
  const toggle = async (key: keyof CoachReminders) => {
    const next = { ...on, [key]: !on[key] };
    const r = await saveReminders(kv, academy, next);
    if (r.ok) {
      setError(''); setOn(next);
      const synced = await syncReminderPrefs(syncClient, kv, academy, next);
      setNote(synced.ok ? '' : synced.error);
    } else setError(r.error);
  };
  return { on, toggle, error, note };
}

export function RemindersHost(props: { kv: ReminderKV; academy: string; syncClient?: ReminderSyncClient | null }) {
  const r = useReminders(props);
  if (!r) return null;
  const { on, toggle, error, note } = r;
  return <View style={{ gap: 10 }}>
    <Text accessibilityRole="header" style={s.heading}>{REMINDERS_TITLE}</Text>
    <Text style={s.sub}>Reminders never include a child or family detail. Your choices are saved on this device and sent to your account so a scheduled reminder can reach you once it is switched on. Notices show on Today while the app is open.</Text>
    {TOGGLES.map(t => <Pressable key={t.key} accessibilityRole="switch" accessibilityLabel={t.label} accessibilityState={{ checked: on[t.key] }} aria-checked={on[t.key]} onPress={() => toggle(t.key)} style={s.row}>
      <View style={s.grow}><Text style={s.title}>{t.label}</Text><Text style={s.sub}>{t.hint}</Text></View>
      <Text style={s.title}>{on[t.key] ? 'On' : 'Off'}</Text>
    </Pressable>)}
    {error ? <Text accessibilityRole="alert" style={s.sub}>{error}</Text> : null}
    {note ? <Text style={s.sub}>{note}</Text> : null}
  </View>;
}

const s = StyleSheet.create({
  heading: { color: c.white, fontSize: 18, fontWeight: '800' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.raised },
  grow: { flex: 1, gap: 2 }, title: { color: c.white, fontSize: 13.5, fontWeight: '700' }, sub: { color: c.muted, fontSize: 12.5, lineHeight: 18 },
  chev: { color: c.muted, fontSize: 20, fontWeight: '700' },
});
