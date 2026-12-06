import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { wallTime } from '../classes/model';
import { ChildCardPanel } from './ChildCardPanel';
import { pagedAll } from './MonthlyReportCard';
import { isSentReport } from './sendReport';
import { monthKey, monthLabel } from './monthlyReport';
// V7 S-27 (prototype v4 V.cards, G7 screens needs-fix, P98): "<Month> child cards". One row per child with this month's observation count
// (only notes written for that one child, as on the card) and a pill: the card state when approved, else "Little to show" (fewer than 2)
// or "Ready to check". Ready cards come first (v4 sorts by observation count). Tapping a child opens that child's card here.
export const CARDS_SUBTITLE = 'Built from attendance, class topics and your observations. You approve each one.';
export type Pill = { label: 'Little to show' | 'Ready to check' | 'Approved'; tone: 'amber' | 'green' };
export const cardPill = (observations: number, status: string | undefined): Pill =>
  status === 'approved' ? { label: 'Approved', tone: 'green' } : { label: observations < 2 ? 'Little to show' : 'Ready to check', tone: 'amber' };
type Row = { id: string; name: string; n: number; status?: string };
async function loadRows(academy: string, month: string, timezone: string): Promise<Row[]> {
  const db = supabase; if (!db) throw new Error('offline');
  const [y, m] = month.split('-').map(Number);
  const start = wallTime(`${month}-01`, '00:00', timezone), end = wallTime(`${m === 12 ? y + 1 : y}-${String(m === 12 ? 1 : m + 1).padStart(2, '0')}-01`, '00:00', timezone);
  const kids = await pagedAll<{ id: string; name: string }>((f, t) => db.from('students').select('id,name').eq('academy_id', academy).is('archived_at', null).order('name').range(f, t));
  const obs = await pagedAll<{ id: string; note: string }>((f, t) => db.from('observations').select('id,note').eq('academy_id', academy).eq('status', 'recorded').eq('audience', 'student').gte('recorded_at', start).lt('recorded_at', end).order('id').range(f, t));
  const count = new Map<string, number>(), mine = obs.filter(o => !isSentReport(o.note));
  for (let i = 0; i < mine.length; i += 100) {
    const chunk = mine.slice(i, i + 100);
    const rec = await pagedAll<{ observation_id: string; student_id: string }>((f, t) => db.from('observation_recipients').select('observation_id,student_id').eq('academy_id', academy).in('observation_id', chunk.map(o => o.id)).order('observation_id').range(f, t));
    for (const o of chunk) { const r = rec.filter(x => x.observation_id === o.id); if (r.length === 1) count.set(r[0].student_id, (count.get(r[0].student_id) ?? 0) + 1); }
  }
  const cards = await pagedAll<{ student_id: string; status: string }>((f, t) => db.from('child_cards').select('student_id,status').eq('academy_id', academy).eq('month', month).order('student_id').range(f, t));
  const st = new Map(cards.map(k => [k.student_id, k.status]));
  return kids.map(k => ({ id: k.id, name: k.name, n: count.get(k.id) ?? 0, status: st.get(k.id) })).sort((a, b) => b.n - a.n || a.name.localeCompare(b.name));
}
export function ChildCardsList({ academy, academyName, timezone, disabled, now }: { academy: string; academyName: string; timezone: string; disabled: boolean; now?: Date }) {
  const month = monthKey((now ?? new Date()).toISOString(), timezone);
  const [rows, setRows] = useState<Row[] | null>(null), [failed, setFailed] = useState(false), [open, setOpen] = useState<Row | null>(null), [reload, setReload] = useState(0);
  useEffect(() => { let on = true; setRows(null); setFailed(false); void loadRows(academy, month, timezone).then(r => { if (on) setRows(r); }).catch(() => { if (on) setFailed(true); }); return () => { on = false; }; }, [academy, month, timezone, reload]);
  if (open) return <View style={s.wrap}>
    <Pressable accessibilityRole="button" accessibilityLabel="Back to child cards" onPress={() => { setOpen(null); setReload(n => n + 1); }} style={s.chip}><Text style={s.btnText}>Back to child cards</Text></Pressable>
    <ChildCardPanel key={open.id} academy={academy} academyName={academyName} timezone={timezone} student={open.id} name={open.name} disabled={disabled} />
  </View>;
  return <View style={s.wrap}>
    <Text accessibilityRole="header" style={s.title}>{monthLabel(month).split(' ')[0]} child cards</Text>
    <Text style={s.sub}>{CARDS_SUBTITLE}</Text>
    {failed ? <View style={s.wrap}><Text accessibilityRole="alert" style={s.err}>The child cards could not be loaded. Check the connection and try again.</Text><Pressable accessibilityRole="button" accessibilityLabel="Try again" onPress={() => setReload(n => n + 1)} style={s.chip}><Text style={s.btnText}>Try again</Text></Pressable></View>
      : !rows ? <Text style={s.sub}>Preparing the child cards…</Text>
      : !rows.length ? <Text style={s.sub}>No children.</Text>
      : rows.map(r => { const p = cardPill(r.n, r.status), obs = `${r.n} observation${r.n === 1 ? '' : 's'}`; return <Pressable key={r.id} accessibilityRole="button" accessibilityLabel={`Open ${r.name} card, ${obs}, ${p.label}`} onPress={() => setOpen(r)} style={s.row}>
        <View style={{ flex: 1 }}><Text style={s.name}>{r.name}</Text><Text style={s.sub}>{obs}</Text></View>
        <Text style={[s.pill, p.tone === 'green' ? s.green : s.amber]}>{p.label}</Text>
      </Pressable>; })}
  </View>;
}
const s = StyleSheet.create({ wrap: { gap: 10 }, title: { fontSize: 20, fontWeight: '800', color: c.text }, sub: { fontSize: 13, color: c.muted ?? c.text }, err: { color: c.rose ?? '#b00', fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, padding: 12, borderWidth: 1, borderColor: c.border, borderRadius: 14, backgroundColor: c.surface }, name: { fontSize: 15, fontWeight: '800', color: c.text },
  pill: { fontSize: 12, fontWeight: '800', paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, overflow: 'hidden' }, amber: { backgroundColor: '#FCEBC6', color: '#7A4B00' }, green: { backgroundColor: '#D8F0DE', color: '#1E5B2E' },
  chip: { borderWidth: 1, borderColor: c.border, borderRadius: 18, paddingVertical: 10, paddingHorizontal: 14, alignSelf: 'flex-start' }, btnText: { fontWeight: '800', color: c.text } });
