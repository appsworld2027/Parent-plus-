// 15.07 notice surface (V4+): runs dueReminders (src/classes/coachReminders.ts) on Today and shows what is due as a dismissable in-app notice.
// Device only. Behind the shared personalisedSpace flag AND the coach's own opt-in toggles (all off at first): flag off, or no toggle on, renders nothing and loads nothing.
// Any read failure shows nothing (fail closed). The text names a batch and a time or a count, never a child or family. No scheduled push: that needs a hosted job (D-V4P-L7-02).
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { dueReminders, loadDismissed, loadReminders, reminderAction, saveDismissed, type DueReminder, type ReminderKV } from '../../classes/coachReminders';
import { dayRange, localParts, type ClassSession } from '../../classes/model';
import { Text } from '../../ui/Typography';
import { coachColors as c } from '../../ui/coachTheme';
import { useSpaceFlag } from './SpaceFlag';

export type ReminderInput = { sessions: ClassSession[]; batchNames: Record<string, string>; holidayDates: string[]; drafts: number };
type Rows = PromiseLike<{ data: unknown; error: unknown }>;
type Q = { select: (c: string) => Q; eq: (c: string, v: unknown) => Q; gte: (c: string, v: unknown) => Q; lt: (c: string, v: unknown) => Q; is: (c: string, v: unknown) => Q; limit: (n: number) => Rows } & Rows;
export type ReminderReadClient = { from: (t: string) => unknown };

// Reads only what the three reminders need: today's classes, batch names, holiday dates, the feedback-draft count. Any error rejects.
export function reminderInputFor(client: ReminderReadClient, academy: string, timezone: string, now: Date = new Date()): () => Promise<ReminderInput> {
  return async () => {
    const q = (t: string) => client.from(t) as Q;
    const range = dayRange(localParts(now.toISOString(), timezone).date, timezone);
    const [sess, batches, hol, drafts] = await Promise.all([
      q('class_sessions').select('id,batch_id,starts_at,ends_at,room,status,attendance_revision').eq('academy_id', academy).gte('starts_at', range.start).lt('starts_at', range.end).limit(200),
      q('batches').select('id,name').eq('academy_id', academy).is('archived_at', null).limit(1000),
      q('academy_holidays').select('on_date').eq('academy_id', academy).limit(1000),
      q('observations').select('id').eq('academy_id', academy).eq('status', 'draft').limit(100),
    ]);
    for (const r of [sess, batches, hol, drafts]) if (r.error) throw new Error('reminder read failed');
    return {
      sessions: (sess.data ?? []) as ClassSession[],
      batchNames: Object.fromEntries(((batches.data ?? []) as { id: string; name: string }[]).map(b => [b.id, b.name])),
      holidayDates: ((hol.data ?? []) as { on_date: string }[]).map(h => h.on_date),
      drafts: ((drafts.data ?? []) as unknown[]).length,
    };
  };
}

export function SpaceReminderNotice({ kv, academy, timezone, load, onAction, now = () => new Date() }: {
  kv: ReminderKV; academy: string; timezone: string; load: () => Promise<ReminderInput>; onAction: (kind: DueReminder['kind']) => void; now?: () => Date;
}) {
  const flag = useSpaceFlag();
  const [due, setDue] = useState<DueReminder[]>([]);
  const [gone, setGone] = useState<string[]>([]);
  useEffect(() => {
    let live = true; setDue([]);
    if (!flag.ready || !flag.enabled) return () => { live = false; };
    (async () => {
      try {
        const on = await loadReminders(kv, academy);
        if (!on.beforeClass && !on.endOfDay && !on.holiday) return; // nothing opted in: no load at all
        const [input, dismissed] = await Promise.all([load(), loadDismissed(kv, academy)]);
        if (!live) return;
        setGone(dismissed);
        setDue(dueReminders(on, { ...input, now: now(), timezone }));
      } catch { if (live) setDue([]); }
    })();
    return () => { live = false; };
  }, [flag.ready, flag.enabled, academy, timezone]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = due.filter(d => !gone.includes(d.key));
  if (!flag.ready || !flag.enabled || !shown.length) return null;
  const dismiss = (key: string) => { const next = [...gone, key]; setGone(next); void saveDismissed(kv, academy, next); };
  return <View accessibilityLiveRegion="polite" style={{ gap: 8, marginBottom: 12 }}>
    {shown.map(d => { const a = reminderAction(d.kind); return <View key={d.key} style={s.card}>
      <Text style={s.text}>{d.text}</Text>
      <View style={s.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel={a.label} onPress={() => onAction(d.kind)} style={s.tap}><Text style={s.link}>{a.label}</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss reminder" onPress={() => dismiss(d.key)} style={s.tap}><Text style={s.muted}>Dismiss</Text></Pressable>
      </View>
    </View>; })}
  </View>;
}

const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: 16, padding: 14, gap: 6 },
  text: { color: c.text, fontSize: 14, fontWeight: '700' },
  actions: { flexDirection: 'row', gap: 16 },
  tap: { minHeight: 44, justifyContent: 'center' },
  link: { color: c.text, textDecorationLine: 'underline', fontSize: 13.5 },
  muted: { color: c.muted, fontSize: 13.5 },
});
