import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { supabase } from '../auth/client';
import { localParts, wallTime, type ClassDraft } from './model';
import { saveClass } from './service';
import { loadHolidayDates } from '../holidays/rules';
import { DEFAULT_WEEKS, createRepeats, planRepeats, type RepeatItem, type RepeatSkip } from './repeat';

// Repeating classes for one batch (G2). Preview first; nothing is created until Create is tapped. New classes appear in the Parent schedule like any class; no message is sent.
type Existing = { batch_id: string; starts_at: string };
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
async function defaultLoadExisting(academy: string, batch: string, from: string): Promise<Existing[]> {
  if (!supabase) throw new Error('Client unavailable');
  const r = await supabase.from('class_sessions').select('batch_id,starts_at').eq('academy_id', academy).eq('batch_id', batch).gte('starts_at', from).limit(1000);
  if (r.error) throw r.error; return (r.data ?? []) as Existing[];
}
export function RepeatClassesCard({ academy, timezone, batch, batchName, room, loadExisting = (a, b, f) => defaultLoadExisting(a, b, f), save = saveClass, newId = randomUUID, loadHolidays = (a: string) => supabase ? loadHolidayDates(supabase as never, a) : Promise.resolve([] as string[]) }: { academy: string; timezone: string; batch: string; batchName: string; room: string;
  loadExisting?: (academy: string, batch: string, from: string) => Promise<Existing[]>; save?: (a: string, d: ClassDraft, tz: string) => Promise<unknown>; newId?: () => string; loadHolidays?: (academy: string) => Promise<string[]> }) {
  const [open, setOpen] = useState(false), [date, setDate] = useState(() => localParts(new Date().toISOString(), timezone).date), [start, setStart] = useState('16:00'), [end, setEnd] = useState('17:00'), [weeks, setWeeks] = useState(String(DEFAULT_WEEKS));
  const [items, setItems] = useState<RepeatItem[] | null>(null), [skipped, setSkipped] = useState<RepeatSkip[]>([]), [error, setError] = useState(''), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function preview() {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice(''); setItems(null);
    try {
      let existing: Existing[] = [];
      try { existing = await loadExisting(academy, batch, (() => { try { return wallTime(date, '00:00', timezone); } catch { return new Date(0).toISOString(); } })()); }
      catch { setError('Could not check existing classes. Nothing was created.'); return; }
      let holidayDates: string[] = [], missed = false; try { holidayDates = await loadHolidays(academy); } catch { missed = true; }
      const w = /^\d+$/.test(weeks.trim()) ? Number(weeks.trim()) : NaN;
      const plan = planRepeats({ batch, startDate: date.trim(), startTime: start.trim(), endTime: end.trim(), room, weeks: w }, { timezone, existing, holidayDates, newId });
      if (!plan.ok) { setError(plan.reason); return; }
      setItems(plan.items); setSkipped(plan.skipped); if (missed) setNotice('Your own holidays could not be checked, so none were skipped.');
    } finally { lock.current = false; setBusy(false); }
  }
  async function create() {
    if (!items || !items.length || busy || lock.current) return; lock.current = true; setBusy(true); setError('');
    try {
      const r = await createRepeats(academy, items, timezone, save);
      const made = `${r.created} ${r.created === 1 ? 'class' : 'classes'} created in ${batchName}.`;
      if (r.failed) { setNotice(`${made} ${r.failed} could not be saved: ${r.firstError}. Preview again to add only the missing ones.`); } else setNotice(made);
      setItems(null); setSkipped([]);
    } finally { lock.current = false; setBusy(false); }
  }
  if (!open) return <View style={s.card}><Btn label="Repeat a class weekly" soft onPress={() => setOpen(true)} />{!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}</View>;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Repeat a class weekly</Text>
    <Text style={s.small}>Pick the first date, the times and how many weeks. You see the list before anything is created.</Text>
    <TextInput accessibilityLabel="First class date" value={date} onChangeText={v => { setDate(v); setItems(null); }} placeholder="First class date (YYYY-MM-DD)" style={s.input} />
    <TextInput accessibilityLabel="Start time" value={start} onChangeText={v => { setStart(v); setItems(null); }} placeholder="Start time (HH:MM)" style={s.input} />
    <TextInput accessibilityLabel="End time" value={end} onChangeText={v => { setEnd(v); setItems(null); }} placeholder="End time (HH:MM)" style={s.input} />
    <TextInput accessibilityLabel="Number of weeks" value={weeks} onChangeText={v => { setWeeks(v); setItems(null); }} placeholder="Number of weeks (1 to 12)" style={s.input} />
    <Btn label="Preview repeating classes" disabled={busy} onPress={() => { void preview(); }} />
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    {items && <View>
      <Text style={s.bold}>{items.length ? `${items.length} ${items.length === 1 ? 'class' : 'classes'} will be created` : 'No classes to create'}</Text>
      {items.map(i => <Text key={i.draft.id} style={s.small}>{i.date} · {i.startTime} to {i.endTime}</Text>)}
      {skipped.map(k => <Text key={k.date} style={s.small}>Skipped: {k.date} ({k.reason === 'holiday' ? `holiday, ${k.detail}` : k.reason === 'already scheduled' ? 'already scheduled' : 'clock change'})</Text>)}
      {items.length > 0 && <Btn label={`Create ${items.length} ${items.length === 1 ? 'class' : 'classes'}`} disabled={busy} onPress={() => { void create(); }} />}
    </View>}
    <Btn label="Close" soft disabled={busy} onPress={() => { setOpen(false); setItems(null); setError(''); }} />
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700', marginTop: 8 }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 12, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
