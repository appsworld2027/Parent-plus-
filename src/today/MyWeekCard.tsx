import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { batchNames } from '../staff/staffBatches';
import type { Academy } from '../auth/AuthProvider';
import { localParts } from '../classes/model';
import { buildWeek, weekDayLabel, type Week, type WeekAcademy, type WeekSource } from './myWeek';
import { providerWeekWarnings } from '../provider/weekWarningProvider';
import { addOwnSlot, loadOwnSlots, type AddOwnSlotResult, type OwnSlotInput, type OwnSlotsResult } from '../classes/ownSlots';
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
        // P121: a Coach reads names through staff_batch_list (a refusal shows "could not load"); owner and admin keep the table read.
        batchNames(academy.id, () => supabase!.from('batches').select('id,name').eq('academy_id', academy.id))]);
      if (sessions.error) throw sessions.error; if (batches.error) throw batches.error;
      if ((sessions.data?.length ?? 0) > 500) throw new Error('Too many classes to show the whole week'); // never show a silently cut week
      return [{ id: academy.id, name: academy.name, timezone: academy.timezone, batches: Object.fromEntries((batches.data ?? []).map(b => [b.id as string, b.name as string])), sessions: (sessions.data ?? []) as WeekAcademy['sessions'], error: false }];
    } catch { return [{ id: academy.id, name: academy.name, timezone: academy.timezone, batches: {}, sessions: [], error: true }]; }
  } };
}
// S-16 B5 (v4 `myweek` "Add your own slot"): the coach adds a private lesson; on success the week reloads, on refusal the reason is shown.
export type AddSlot = (input: OwnSlotInput) => Promise<AddOwnSlotResult>;
function AddSlotForm({ start, add, onAdded }: { start: string; add: AddSlot; onAdded: () => void }) {
  const [v, setV] = useState<OwnSlotInput>({ date: start, start: '', end: '', place: '' }), [note, setNote] = useState<{ text: string; ok: boolean; field?: 'date' } | null>(null), [busy, setBusy] = useState(false), lock = useRef(false);
  // QA-DEF-1910: a refusal about one field (an impossible date) is shown next to that field.
  const field = (label: string, key: keyof OwnSlotInput, placeholder: string) => <View style={s.field}><Text style={s.label}>{label}</Text>
    <TextInput accessibilityLabel={label} value={v[key]} placeholder={placeholder} onChangeText={t => setV(cur => ({ ...cur, [key]: t }))} style={s.input} />
    {key === 'date' && note?.field === 'date' && <Text testID="own-slot-date-error" accessibilityLiveRegion="polite" style={s.error}>{note.text}</Text>}</View>;
  const submit = async () => {
    if (lock.current) return; lock.current = true; setBusy(true); setNote(null);
    try { const r = await add({ ...v, place: v.place.trim() }); if (r.ok) { setNote({ text: 'Added to My Week.', ok: true }); setV(cur => ({ ...cur, start: '', end: '', place: '' })); onAdded(); } else setNote({ text: r.reason, ok: false, ...(r.field ? { field: r.field } : {}) }); }
    catch { setNote({ text: 'Could not add the slot. Nothing was saved.', ok: false }); } finally { lock.current = false; setBusy(false); }
  };
  return <View testID="add-own-slot" style={s.add}><Text style={s.strong}>Add your own slot</Text>
    {field('Date', 'date', 'YYYY-MM-DD')}{field('Start', 'start', 'HH:MM')}{field('End', 'end', 'HH:MM')}{field('Where or what', 'place', 'Home tuition, studio…')}
    <Pressable accessibilityRole="button" accessibilityLabel="Add to My Week" disabled={busy} onPress={() => void submit()} style={[s.button, busy && s.disabled]}><Text style={s.buttonLabel}>Add to My Week</Text></Pressable>
    {note && !note.field && <Text accessibilityLiveRegion="polite" style={note.ok ? s.hint : s.error}>{note.text}</Text>}
  </View>;
}
export function MyWeekCard({ source, start, reloadKey = 0, onWeek, notes, ownSlots, addSlot }: { source: WeekSource; start: string; reloadKey?: number; onWeek?: (week: Week | null) => void; notes?: WeekNotes; ownSlots?: OwnSlotSource; addSlot?: AddSlot }) {
  const [week, setWeek] = useState<Week | null>(null), [tries, setTries] = useState(0), [extra, setExtra] = useState<WeekNotesResult | null>(null);
  useEffect(() => { let alive = true; setExtra(null);
    const own: Promise<OwnSlot[] | null> = ownSlots ? ownSlots(start, lastDay(start)).then(r => (r.ok ? r.slots : null)).catch(() => null) : Promise.resolve([]);
    Promise.all([source.load(), own]).then(([a, slots]) => { if (alive) { const w = buildWeek(a, start, slots ?? []); if (!slots) Object.assign(w, { failed: [...w.failed, 'your private lessons'], empty: false, message: '' }); /* never an "empty" week when a source failed */ setWeek(w); onWeek?.(w);
    notes?.(a).then(r => { if (alive) setExtra(r); }).catch(() => { if (alive) setExtra({ ok: false, reason: 'Warnings could not be loaded.' }); }); } })
    .catch(() => { if (alive) setWeek({ days: [], failed: ['your academies'], empty: false, message: '' }); }); return () => { alive = false; }; }, [source, start, tries, reloadKey]); // eslint-disable-line react-hooks/exhaustive-deps
  return <WeekView week={week} notes={extra} onRetry={() => setTries(n => n + 1)}>{addSlot && <AddSlotForm start={start} add={addSlot} onAdded={() => setTries(n => n + 1)} />}</WeekView>;
}
export function WeekView({ week, onRetry, notes, children }: { week: Week | null; onRetry: () => void; notes?: WeekNotesResult | null; children?: React.ReactNode }) {
  return <View style={s.card}><Text accessibilityRole="header" style={s.title}>My week</Text>
    <Text style={s.hint}>Only you see this. From other academies it shows time and place only: no children or fees.</Text>
    {notes && !notes.ok && <Text testID="week-notes-failed" style={s.error}>{notes.reason}</Text>}
    {notes?.ok && notes.lines.map(l => <Text key={l} testID="week-note" style={s.warn}>{l}</Text>)}
    {!week ? <Text style={s.hint}>Loading your week…</Text> : <>
      {week.failed.length > 0 && <View testID="week-failed"><Text style={s.error}>Could not load: {week.failed.join(', ')}. The rest of your week is shown.</Text><Text accessibilityRole="button" onPress={onRetry} style={s.link}>Retry</Text></View>}
      {week.empty && <Text style={s.hint}>{week.message}</Text>}
      {week.days.filter(d => d.items.length).map(d => <View key={d.date} style={s.day}><Text style={s.strong}>{weekDayLabel(d.date)}</Text>
        {d.items.map(i => <View key={`${d.date}-${i.id}`} style={s.item}><Text testID="week-item" style={[s.body, i.cancelled && s.cancelled]}>{i.time} · {i.batch} · {i.academy}{i.cancelled ? ' · cancelled' : ''}{i.crossAcademy ? ' · clashes with another academy' : ''}</Text>
          {!!i.warning && <Text testID="week-warning" style={s.warn}>{i.warning}</Text>}</View>)}</View>)}
    </>}{children}</View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, gap: 8, marginBottom: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 16 }, day: { gap: 4 },
  strong: { color: c.text, fontWeight: '700' }, body: { color: c.text, fontSize: 13.5 }, hint: { color: c.muted, fontSize: 13 }, error: { color: c.rose, fontSize: 13 }, link: { color: c.sky, fontWeight: '700', paddingVertical: 6 }, cancelled: { textDecorationLine: 'line-through', color: c.muted }, warn: { color: c.text, fontSize: 13.5, fontWeight: '600' }, item: { gap: 2 },
  add: { gap: 8, marginTop: 8, paddingTop: 10, borderTopWidth: 1, borderTopColor: c.border }, field: { gap: 4 }, label: { fontSize: 12.5, fontWeight: '600', color: c.muted },
  input: { backgroundColor: c.raised, borderRadius: 12, borderWidth: 1, borderColor: c.outline, color: c.text, paddingHorizontal: 12, paddingVertical: 9, fontSize: 15 },
  button: { backgroundColor: c.sun, borderRadius: 14, paddingVertical: 12, alignItems: 'center' }, buttonLabel: { fontSize: 14.5, fontWeight: '700', color: c.black }, disabled: { opacity: 0.5 } });
export function LiveMyWeek({ academy, reloadKey = 0, onWeek }: { academy: Pick<Academy, 'id' | 'name' | 'timezone'>; reloadKey?: number; onWeek?: (week: Week | null) => void }) {
  const start = localParts(new Date().toISOString(), academy.timezone).date;
  const source = useMemo(() => ownedAcademySource(academy, start), [academy.id, academy.name, academy.timezone, start]); // eslint-disable-line react-hooks/exhaustive-deps
  const notes = useMemo(() => rentalNotes(supabase as never, academy.id, start), [academy.id, start]);
  const ownSlots = useMemo<OwnSlotSource>(() => (from, to) => loadOwnSlots(supabase as never, academy.id, from, to), [academy.id]);
  const addSlot = useMemo<AddSlot>(() => input => addOwnSlot(supabase as never, academy.id, input), [academy.id]);
  return <MyWeekCard source={source} start={start} reloadKey={reloadKey} onWeek={onWeek} notes={notes} ownSlots={ownSlots} addSlot={addSlot} />;
}
