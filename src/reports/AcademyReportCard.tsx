import { assertWithinPages } from '../shared/paging';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { monthKey, monthLabel, previousMonth } from './monthlyReport';
import { REPORT_DEFINITIONS, academyAttendance, type AcademyAttendance, type RMark, type RSession } from './academyReport';

// Academy attendance report for one month (G6b). Rebuilt from tests/component/G6.interact.test.tsx after the original source was lost.
type Client = { from: (t: string) => any };
const PAGE = 1000;
export async function paged<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) { assertWithinPages(from, PAGE, 'report rows'); const r = await page(from, from + PAGE - 1); if (r.error) throw r.error; const d = (r.data ?? []) as T[]; out.push(...d); if (d.length < PAGE) return out; }
}
const nextMonth = (m: string) => { const [y, mo] = m.split('-').map(Number); return mo === 12 ? `${y + 1}-01` : `${y}-${String(mo + 1).padStart(2, '0')}`; };
export function AcademyReportCard({ academy, timezone, now, client = supabase as unknown as Client | null }: { academy: string; timezone: string; now?: Date; client?: Client | null }) {
  const current = monthKey((now ?? new Date()).toISOString(), timezone), [month, setMonth] = useState(current), [data, setData] = useState<AcademyAttendance | null>(null), [failed, setFailed] = useState(false), seq = useRef(0);
  const load = useCallback(async (m: string) => {
    const mine = ++seq.current; setData(null); setFailed(false);
    try {
      if (!client) throw new Error('offline');
      const from = new Date(Date.parse(`${m}-01T00:00:00Z`) - 2 * 86_400_000).toISOString(), to = new Date(Date.parse(`${nextMonth(m)}-01T00:00:00Z`) + 2 * 86_400_000).toISOString();
      const sessions = await paged<RSession>((a, b) => client.from('class_sessions').select('id,starts_at,status').eq('academy_id', academy).gte('starts_at', from).lt('starts_at', to).order('starts_at').range(a, b));
      const inMonth = sessions.filter(s => monthKey(s.starts_at, timezone) === m), marks: RMark[] = [];
      for (let i = 0; i < inMonth.length; i += 100) marks.push(...await paged<RMark>((a, b) => client.from('attendance').select('session_id,status').eq('academy_id', academy).in('session_id', inMonth.slice(i, i + 100).map(s => s.id)).order('session_id').order('student_id').range(a, b)));
      if (mine === seq.current) setData(academyAttendance(sessions, marks, m, timezone, now ?? new Date()));
    } catch { if (mine === seq.current) setFailed(true); }
  }, [academy, client, timezone, now]);
  useEffect(() => { void load(month); }, [load, month]);
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Attendance report · {monthLabel(month)}</Text>
    <View style={s.row}><Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={() => setMonth(previousMonth(month))} style={s.btn}><Text style={s.btnText}>◀ Previous</Text></Pressable>
      {month < current && <Pressable accessibilityRole="button" accessibilityLabel="Next month" onPress={() => setMonth(nextMonth(month))} style={s.btn}><Text style={s.btnText}>Next ▶</Text></Pressable>}</View>
    {failed ? <><Text accessibilityRole="alert" style={s.err}>The report could not be loaded. Nothing was changed.</Text><Pressable accessibilityRole="button" accessibilityLabel="Try again" onPress={() => { void load(month); }} style={s.btn}><Text style={s.btnText}>Try again</Text></Pressable></>
      : !data ? <Text style={s.small}>Loading…</Text>
      : data.empty ? <Text style={s.small}>No classes were scheduled this month.</Text>
      : <>
        <Text style={s.bold}>Classes held: {data.held}{data.cancelled ? ` (${data.cancelled} cancelled)` : ''}</Text>
        <Text style={s.small}>Present {data.present} · Late {data.late} · Absent {data.absent} · Excused {data.excused}</Text>
        <Text style={s.bold}>{data.ratePercent === null ? 'Attendance rate: not enough marks yet' : `Attendance rate: ${data.ratePercent}%`}</Text>
      </>}
    {REPORT_DEFINITIONS.map(d => <Text key={d.name} style={s.small}>{d.name}: {d.text}</Text>)}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700', marginTop: 8 }, small: { color: c.text, opacity: 0.75, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, row: { flexDirection: 'row', gap: 8 },
  btn: { borderWidth: 1, borderColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.text, fontWeight: '700' } });
