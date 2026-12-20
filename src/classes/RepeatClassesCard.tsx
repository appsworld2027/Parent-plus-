import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { randomUUID } from 'expo-crypto';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { localParts, wallTime, type ClassDraft } from './model';
import { saveClass } from './service';
import { loadHolidayDates } from '../holidays/rules';
import { DEFAULT_WEEKS, MAX_WEEKS, createRepeats, planWeekdays, type RepeatItem, type RepeatSkip } from './repeat';
import { applyTemplate, type BatchTemplate } from '../curriculum';

// Repeating classes for one batch (G2). Preview first; nothing is created until Create is tapped. New classes appear in the Parent schedule like any class; no message is sent.
// S-15 v4 control (P97): day chips, Start and End, Starting from (today by default; the old card's first date stays possible) and Generate up to, then "Preview dates".
type Existing = { batch_id: string; starts_at: string };
// Monday first as in the v4 prototype; Sunday kept so no weekday the old card allowed is lost. Values use 0 = Sunday.
const DAYS: [number, string, string][] = [[1, 'Mon', 'Monday'], [2, 'Tue', 'Tuesday'], [3, 'Wed', 'Wednesday'], [4, 'Thu', 'Thursday'], [5, 'Fri', 'Friday'], [6, 'Sat', 'Saturday'], [0, 'Sun', 'Sunday']];
const plusDays = (d: string, k: number) => { const t = Date.parse(`${d}T12:00:00Z`); return Number.isNaN(t) ? d : new Date(t + k * 86_400_000).toISOString().slice(0, 10); };
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
async function defaultLoadExisting(academy: string, batch: string, from: string): Promise<Existing[]> {
  if (!supabase) throw new Error('Client unavailable');
  const r = await supabase.from('class_sessions').select('batch_id,starts_at').eq('academy_id', academy).eq('batch_id', batch).gte('starts_at', from).limit(1000);
  if (r.error) throw r.error; return (r.data ?? []) as Existing[];
}
export function RepeatClassesCard({ academy, timezone, batch, batchName, room, loadExisting = (a, b, f) => defaultLoadExisting(a, b, f), save = saveClass, newId = randomUUID, loadHolidays = (a: string) => supabase ? loadHolidayDates(supabase as never, a) : Promise.resolve([] as string[]), templateSlot, onCreated }: { academy: string; timezone: string; batch: string; batchName: string; room: string;
  loadExisting?: (academy: string, batch: string, from: string) => Promise<Existing[]>; save?: (a: string, d: ClassDraft, tz: string) => Promise<unknown>; newId?: () => string; loadHolidays?: (academy: string) => Promise<string[]>;
  // V4+ 15.08: optional slot (flag-gated by the caller) that offers saved batch templates; picking one PLANS dates here (nothing is created until Create).
  templateSlot?: (p: { disabled: boolean; onApply: (t: BatchTemplate) => void }) => React.ReactNode;
  /** QA-DEF-12905: notifies Schedule to refresh its day list immediately after repeating classes are created. */
  onCreated?: () => void }) {
  const [open, setOpen] = useState(false), [date, setDate] = useState(() => localParts(new Date().toISOString(), timezone).date), [start, setStart] = useState('16:00'), [end, setEnd] = useState('17:00');
  const [until, setUntil] = useState(() => plusDays(date, 7 * (DEFAULT_WEEKS - 1))), [days, setDays] = useState<number[]>([]);
  const [items, setItems] = useState<RepeatItem[] | null>(null), [skipped, setSkipped] = useState<RepeatSkip[]>([]), [error, setError] = useState(''), [notice, setNotice] = useState(''), [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function preview() {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice(''); setItems(null);
    try {
      let existing: Existing[] = [];
      try { existing = await loadExisting(academy, batch, (() => { try { return wallTime(date, '00:00', timezone); } catch { return new Date(0).toISOString(); } })()); }
      catch { setError('Could not check existing classes. Nothing was created.'); return; }
      let holidayDates: string[] = [], missed = false; try { holidayDates = await loadHolidays(academy); } catch { missed = true; }
      const plan = planWeekdays({ batch, days, from: date.trim(), until: until.trim(), startTime: start.trim(), endTime: end.trim(), room }, { timezone, existing, holidayDates, newId });
      if (!plan.ok) { setError(plan.reason); return; }
      setItems(plan.items); setSkipped(plan.skipped); if (missed) setNotice('Your own holidays could not be checked, so none were skipped.');
    } finally { lock.current = false; setBusy(false); }
  }
  // 15.08: a template fills the form (days, start, end) and previews its planned dates through applyTemplate (repeat.ts); Create is still a separate tap.
  async function applyFromTemplate(t: BatchTemplate) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError(''); setNotice(''); setItems(null);
    try {
      const end = (() => { const m = Number(t.startTime.slice(0, 2)) * 60 + Number(t.startTime.slice(3)) + t.minutes; return m >= 1440 ? '' : `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; })();
      setDays(t.weekdays); setStart(t.startTime); setEnd(end);
      const weeks = Math.min(MAX_WEEKS, Math.max(1, t.programmeWeeks ?? DEFAULT_WEEKS));
      setUntil(plusDays(date, 7 * (weeks - 1)));
      let existing: Existing[] = [];
      try { existing = await loadExisting(academy, batch, (() => { try { return wallTime(date, '00:00', timezone); } catch { return new Date(0).toISOString(); } })()); }
      catch { setError('Could not check existing classes. Nothing was created.'); return; }
      let holidayDates: string[] = [], missed = false; try { holidayDates = await loadHolidays(academy); } catch { missed = true; }
      const plan = applyTemplate(t, { batchId: batch, startDate: date.trim(), weeks, timezone, existing, holidayDates, newId });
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
      if (r.created > 0) onCreated?.();
    } finally { lock.current = false; setBusy(false); }
  }
  if (!open) return <View style={s.card}><Btn label="Repeat a class weekly" soft onPress={() => setOpen(true)} />{!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}</View>;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Repeat a class weekly</Text>
    <Text style={s.small}>Preview first. Retrying creates no duplicates.</Text>
    {templateSlot?.({ disabled: busy, onApply: t => { void applyFromTemplate(t); } })}
    <Text style={s.label}>Days</Text>
    <View style={s.chips}>{DAYS.map(([v, short, long]) => { const on = days.includes(v); return <Pressable key={v} accessibilityRole="button" accessibilityLabel={long} aria-pressed={on} accessibilityState={{ selected: on, disabled: busy }} disabled={busy} onPress={() => { setDays(d => on ? d.filter(x => x !== v) : [...d, v]); setItems(null); }} style={[s.chip, on && s.chipOn]}><Text style={on ? s.chipTextOn : s.chipText}>{short}</Text></Pressable>; })}</View>
    <Text style={s.label}>Start</Text>
    <TextInput accessibilityLabel="Start time" value={start} onChangeText={v => { setStart(v); setItems(null); }} placeholder="HH:MM" style={s.input} />
    <Text style={s.label}>End</Text>
    <TextInput accessibilityLabel="End time" value={end} onChangeText={v => { setEnd(v); setItems(null); }} placeholder="HH:MM" style={s.input} />
    <Text style={s.label}>Starting from</Text>
    <TextInput accessibilityLabel="Starting from" value={date} onChangeText={v => { setDate(v); setItems(null); }} placeholder="YYYY-MM-DD" style={s.input} />
    <Text style={s.label}>Generate up to</Text>
    <TextInput accessibilityLabel="Generate up to" value={until} onChangeText={v => { setUntil(v); setItems(null); }} placeholder="YYYY-MM-DD (up to 12 weeks)" style={s.input} />
    <Btn label="Preview dates" disabled={busy} onPress={() => { void preview(); }} />
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    {items && <View>
      <Text style={s.bold}>{items.length ? `${items.length} ${items.length === 1 ? 'class' : 'classes'} will be created` : 'No classes to create'}</Text>
      {!items.length && <Text style={s.small}>Nothing new: they already exist or fall on holidays.</Text>}
      {items.map(i => <Text key={i.draft.id} style={s.small}>{i.date} · {i.startTime} to {i.endTime}</Text>)}
      {skipped.map(k => <Text key={k.date} style={s.small}>Skipped: {k.date} ({k.reason === 'holiday' ? `holiday, ${k.detail}` : k.reason === 'already scheduled' ? 'already scheduled' : 'clock change'})</Text>)}
      {items.length > 0 && <Btn label={`Create ${items.length} ${items.length === 1 ? 'class' : 'classes'}`} disabled={busy} onPress={() => { void create(); }} />}
    </View>}
    <Btn label="Close" soft disabled={busy} onPress={() => { setOpen(false); setItems(null); setError(''); }} />
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700', marginTop: 8 }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, label: { color: c.text, fontWeight: '600', marginTop: 10 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 }, chip: { borderWidth: 1, borderColor: c.text, borderRadius: 999, paddingVertical: 8, paddingHorizontal: 12, minWidth: 44, alignItems: 'center' }, chipOn: { backgroundColor: c.text }, chipText: { color: c.text, fontWeight: '600' }, chipTextOn: { color: c.surface, fontWeight: '600' },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 12, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
