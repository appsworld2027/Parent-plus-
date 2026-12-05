import React, { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import type { Academy } from '../auth/AuthProvider';
import { localParts } from '../classes/model';
import { buildWeek, weekDayLabel, type Week, type WeekAcademy, type WeekSource } from './myWeek';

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
export function MyWeekCard({ source, start, reloadKey = 0, onWeek }: { source: WeekSource; start: string; reloadKey?: number; onWeek?: (week: Week | null) => void }) {
  const [week, setWeek] = useState<Week | null>(null), [tries, setTries] = useState(0);
  useEffect(() => { let alive = true; source.load().then(a => { if (alive) { const w = buildWeek(a, start); setWeek(w); onWeek?.(w); } }).catch(() => { if (alive) setWeek({ days: [], failed: ['your academies'], empty: false, message: '', warned: {} }); }); return () => { alive = false; }; }, [source, start, tries, reloadKey]);
  return <WeekView week={week} onRetry={() => setTries(n => n + 1)} />;
}
export function WeekView({ week, onRetry }: { week: Week | null; onRetry: () => void }) {
  return <View style={s.card}><Text accessibilityRole="header" style={s.title}>My week</Text>
    {!week ? <Text style={s.hint}>Loading your week…</Text> : <>
      {week.failed.length > 0 && <View testID="week-failed"><Text style={s.error}>Could not load: {week.failed.join(', ')}. The rest of your week is shown.</Text><Text accessibilityRole="button" onPress={onRetry} style={s.link}>Retry</Text></View>}
      {week.empty && <Text style={s.hint}>{week.message}</Text>}
      {week.days.filter(d => d.items.length).map(d => <View key={d.date} style={s.day}><Text style={s.strong}>{weekDayLabel(d.date)}</Text>
        {d.items.map(i => <Text key={i.id} testID="week-item" style={[s.body, i.cancelled && s.cancelled]}>{i.time} · {i.batch} · {i.academy}{i.cancelled ? ' · cancelled' : ''}{week.warned?.[i.id] === 'travel' ? ' · leave time to travel' : ''}{i.clash ? ' · clashes with another academy' : ''}</Text>)}</View>)}
    </>}</View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 8, marginBottom: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 16 }, day: { gap: 4 },
  strong: { color: c.text, fontWeight: '700' }, body: { color: c.text, fontSize: 13.5 }, hint: { color: c.muted, fontSize: 13 }, error: { color: c.rose, fontSize: 13 }, link: { color: c.sky, fontWeight: '700', paddingVertical: 6 }, cancelled: { textDecorationLine: 'line-through', color: c.muted } });
export function LiveMyWeek({ academy, reloadKey = 0, onWeek }: { academy: Pick<Academy, 'id' | 'name' | 'timezone'>; reloadKey?: number; onWeek?: (week: Week | null) => void }) {
  const start = localParts(new Date().toISOString(), academy.timezone).date;
  const source = useMemo(() => ownedAcademySource(academy, start), [academy.id, academy.name, academy.timezone, start]); // eslint-disable-line react-hooks/exhaustive-deps
  return <MyWeekCard source={source} start={start} reloadKey={reloadKey} onWeek={onWeek} />;
}
