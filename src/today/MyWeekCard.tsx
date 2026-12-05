import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import type { Academy } from '../auth/AuthProvider';
import { localParts } from '../classes/model';
import { buildWeek, weekDayLabel, type Week, type WeekAcademy, type WeekSource } from './myWeek';
import { providerWeekWarnings } from '../provider/weekWarningProvider';
import { loadOwnSlots, type OwnSlotsResult } from '../classes/ownSlots';
import type { OwnSlot } from '../classes/weekClash';

// S-16 (P70): the coach's private lessons for the 7 days shown (P74's loadOwnSlots). A failed source is named in "Could not load", never hidden.
export type OwnSlotSource = (from: string, to: string) => Promise<OwnSlotsResult>;
const lastDay = (start: string) => new Date(Date.parse(`${start}T00:00:00Z`) + 6 * 86_400_000).toISOString().slice(0, 10);

// Venue warnings under the week (lane L6, BR-06/BR-07). Clash and travel sentences already sit on each item, so only the rental lines are shown here.
export type WeekNotesResult = { ok: true; lines: string[] } | { ok: false; reason: string };
export type WeekNotes = (academies: WeekAcademy[]) => Promise<WeekNotesResult>;
export function rentalNotes(client: Parameters<typeof providerWeekWarnings>[0], academy: string, today: string): WeekNotes {
  return async academies => {
    const r = await providerWeekWarnings(client, { academy, today, batches: academies.find(a => a.id === academy)?.batches ?? {}, events: [] });
    return r.ok ? { ok: true, lines: r.lines.filter(l => l.kind === 'rental').map(l => l.text) } : r;
  };
}

// Live source: the one academy this sign-in owns. A multi-academy source (candidates 015-018, not active) can replace it without changing the card.
export function ownedAcademySource(academy: Pick<Academy, 'id' | 'name' | 'timezone'>, start: string): WeekSource {
  return { async load(): Promise<WeekAcademy[]> {
    const from = new Date(Date.parse(`${start}T00:00:00Z`) - 86_400_000).toISOString(), to = new Date(Date.parse(`${start}T00:00:00Z`) + 8 * 86_400_000).toISOString();
    try {
      if (!supabase) throw new Error('Client unavailable');
      const [sessions, batches] = await Promise.all([
        supabase.from('class_sessions').select('id,batch_id,starts_at,ends_at,room,status,attendance_revision').eq('academy_id', academy.id).gte('starts_at', from).lt('starts_at', to).order('starts_at').limit(501),
        supabase.from('batches').select('id,name').eq('academy_id', academy.id)]);
      if (sessions.error) throw sessions.error; if (batches.error) throw batches.error;
      if ((sessions.data?.length ?? 0) > 500) throw new Error('Too many classes to show the whole week'); // never show a silently cut week
      return [{ id: academy.id, name: academy.name, timezone: academy.timezone, batches: Object.fromEntries((batches.data ?? []).map(b => [b.id as string, b.name as string])), sessions: (sessions.data ?? []) as WeekAcademy['sessions'], error: false }];
    } catch { return [{ id: academy.id, name: academy.name, timezone: academy.timezone, batches: {}, sessions: [], error: true }]; }
  } };
}
export function MyWeekCard({ source, start, reloadKey = 0, onWeek, notes, ownSlots }: { source: WeekSource; start: string; reloadKey?: number; onWeek?: (week: Week | null) => void; notes?: WeekNotes; ownSlots?: OwnSlotSource }) {
  const [week, setWeek] = useState<Week | null>(null), [tries, setTries] = useState(0), [extra, setExtra] = useState<WeekNotesResult | null>(null);
  useEffect(() => { let alive = true; setExtra(null);
    const own: Promise<OwnSlot[] | null> = ownSlots ? ownSlots(start, lastDay(start)).then(r => (r.ok ? r.slots : null)).catch(() => null) : Promise.resolve([]);
    Promise.all([source.load(), own]).then(([a, slots]) => { if (alive) { const w = buildWeek(a, start, slots ?? []); if (!slots) Object.assign(w, { failed: [...w.failed, 'your private lessons'], empty: false, message: '' }); /* never an "empty" week when a source failed */ setWeek(w); onWeek?.(w);
    notes?.(a).then(r => { if (alive) setExtra(r); }).catch(() => { if (alive) setExtra({ ok: false, reason: 'Warnings could not be loaded.' }); }); } })
    .catch(() => { if (alive) setWeek({ days: [], failed: ['your academies'], empty: false, message: '' }); }); return () => { alive = false; }; }, [source, start, tries, reloadKey]); // eslint-disable-line react-hooks/exhaustive-deps
  return <WeekView week={week} notes={extra} onRetry={() => setTries(n => n + 1)} />;
}
export function WeekView({ week, onRetry, notes }: { week: Week | null; onRetry: () => void; notes?: WeekNotesResult | null }) {
  return <View style={s.card}><Text accessibilityRole="header" style={s.title}>My week</Text>
    {notes && !notes.ok && <Text testID="week-notes-failed" style={s.error}>{notes.reason}</Text>}
    {notes?.ok && notes.lines.map(l => <Text key={l} testID="week-note" style={s.warn}>{l}</Text>)}
    {!week ? <Text style={s.hint}>Loading your week…</Text> : <>
      {week.failed.length > 0 && <View testID="week-failed"><Text style={s.error}>Could not load: {week.failed.join(', ')}. The rest of your week is shown.</Text><Text accessibilityRole="button" onPress={onRetry} style={s.link}>Retry</Text></View>}
      {week.empty && <Text style={s.hint}>{week.message}</Text>}
      {week.days.filter(d => d.items.length).map(d => <View key={d.date} style={s.day}><Text style={s.strong}>{weekDayLabel(d.date)}</Text>
        {d.items.map(i => <Text key={i.id} testID="week-item" style={[s.body, i.cancelled && s.cancelled]}>{i.time} · {i.batch} · {i.academy}{i.cancelled ? ' · cancelled' : ''}{i.clash ? ' · clashes with another academy' : ''}{i.warning ? ` · ${i.warning}` : ''}</Text>)}</View>)}
    </>}</View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 8, marginBottom: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 16 }, day: { gap: 4 },
  strong: { color: c.text, fontWeight: '700' }, body: { color: c.text, fontSize: 13.5 }, hint: { color: c.muted, fontSize: 13 }, error: { color: c.rose, fontSize: 13 }, link: { color: c.sky, fontWeight: '700', paddingVertical: 6 }, cancelled: { textDecorationLine: 'line-through', color: c.muted }, warn: { color: c.text, fontSize: 13.5, fontWeight: '600' } });
export function LiveMyWeek({ academy, reloadKey = 0, onWeek }: { academy: Pick<Academy, 'id' | 'name' | 'timezone'>; reloadKey?: number; onWeek?: (week: Week | null) => void }) {
  const start = localParts(new Date().toISOString(), academy.timezone).date;
  const source = useMemo(() => ownedAcademySource(academy, start), [academy.id, academy.name, academy.timezone, start]); // eslint-disable-line react-hooks/exhaustive-deps
  const notes = useMemo(() => rentalNotes(supabase as never, academy.id, start), [academy.id, start]);
  const ownSlots = useMemo<OwnSlotSource>(() => (from, to) => loadOwnSlots(supabase as never, academy.id, from, to), [academy.id]);
  return <MyWeekCard source={source} start={start} reloadKey={reloadKey} onWeek={onWeek} notes={notes} ownSlots={ownSlots} />;
}
