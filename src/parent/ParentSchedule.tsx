import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { localParts } from '../classes/model';
import { Text } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import type { AttendanceSession } from './attendance';
import { loadAttendancePage } from './attendanceService';
import { classTimeLabel } from './attendanceTime';

const DAYS = 7;
const daysFrom = (now: Date, timezone: string) => { const today = Date.parse(`${localParts(now.toISOString(), timezone).date}T12:00:00Z`); return Array.from({ length: DAYS }, (_, i) => new Date(today + i * 86_400_000).toISOString().slice(0, 10)); };
/** This child's classes of the next seven days (QA-DEF-13742). The server decides which classes this parent may see, day by day; marks are not shown here. Mount it with the child as key. */
export function ParentSchedule({ owner, child, childName, timezone }: { owner: string; child: string; childName: string; timezone: string }) {
  const [rows, setRows] = useState<AttendanceSession[] | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0);
  useEffect(() => {
    let live = true; setRows(null); setFailed(false);
    // One day that cannot be read is never shown as a day without classes.
    Promise.all(daysFrom(new Date(), timezone).map(day => loadAttendancePage(owner, child, day))).then(days => { if (live) setRows([...new Map(days.flat().map(r => [r.session_id, r])).values()].filter(r => Date.parse(r.ends_at) > Date.now()).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [owner, child, timezone, again]);
  if (failed) return <View style={s.wrap}><Text role="alert" style={s.muted}>Class times could not be loaded.</Text><Pressable accessibilityRole="button" onPress={() => setAgain(n => n + 1)} style={s.button}><Text style={s.title}>Try again</Text></Pressable></View>;
  if (!rows) return <ActivityIndicator accessibilityLabel="Loading class times" />;
  if (!rows.length) return <Text style={s.muted}>{`No classes for ${childName} in the next ${DAYS} days.`}</Text>;
  return <View style={s.wrap}>{rows.map(r => <View key={r.session_id} style={s.row}><Text style={s.title}>{r.batch_name}</Text><Text style={s.muted}>{classTimeLabel(r.starts_at, timezone)} · {r.workspace_name}</Text>{r.session_status === 'cancelled' && <Text style={s.title}>Cancelled</Text>}</View>)}</View>;
}
const s = StyleSheet.create({ wrap: { gap: 10 }, row: { gap: 3, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.border }, title: { fontSize: 13.5, fontWeight: '800', color: c.text }, muted: { fontSize: 13, lineHeight: 20, color: c.muted }, button: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: c.border } });
