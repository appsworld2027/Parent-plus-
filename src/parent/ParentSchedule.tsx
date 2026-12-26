import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, View } from 'react-native';
import { localParts } from '../classes/model';
import { Text } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import type { AttendanceSession } from './attendance';
import { loadAttendancePage } from './attendanceService';
import { classTimeLabel } from './attendanceTime';
import { zoneName } from '../shared/zoneName';

const DAYS = 7;
const dayOf = (at: string | number, timezone: string) => localParts(new Date(at).toISOString(), timezone).date;
/** The day of `now` where the family lives, moved by whole days. */
const dayAfter = (now: number, timezone: string, days: number) => new Date(Date.parse(`${dayOf(now, timezone)}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
/** The server counts days where the academy is, which may be the day before or after the family's: one more is asked for on both sides, and the family's own calendar decides (QA-DEF-13754). */
const asked = (now: number, timezone: string) => Array.from({ length: DAYS + 2 }, (_, i) => dayAfter(now, timezone, i - 1));
/** This child's classes of the next seven days (QA-DEF-13742). The server decides which classes this parent may see, day by day; marks are not shown here. Mount it with the child as key. */
export function ParentSchedule({ owner, child, childName, timezone }: { owner: string; child: string; childName: string; timezone: string }) {
  const [rows, setRows] = useState<AttendanceSession[] | null>(null), [failed, setFailed] = useState(false), [again, setAgain] = useState(0), [now, setNow] = useState(() => Date.now()), day = dayOf(now, timezone), shown = useRef('');
  // Left open: a class that is over goes, and with a new day the new seventh day is read (QA-DEF-13757).
  useEffect(() => { const look = () => setNow(Date.now()), every = setInterval(look, 60_000), app = AppState.addEventListener('change', s => { if (s === 'active') look(); }); return () => { clearInterval(every); app.remove(); }; }, []);
  useEffect(() => {
    let live = true; const about = `${owner} ${child} ${timezone} ${again}`; if (shown.current !== about) setRows(null); shown.current = about; setFailed(false); // a new day only: what is known stays meanwhile
    // One day that cannot be read is never shown as a day without classes.
    Promise.all(asked(Date.now(), timezone).map(day => loadAttendancePage(owner, child, day))).then(days => { if (live) setRows([...new Map(days.flat().map(r => [r.session_id, r])).values()].filter(r => dayOf(r.starts_at, timezone) <= dayAfter(Date.now(), timezone, DAYS - 1)).sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at))); }, () => { if (live) setFailed(true); });
    return () => { live = false; };
  }, [owner, child, timezone, again, day]);
  const ahead = rows?.filter(r => Date.parse(r.ends_at) > now);
  if (failed) return <View style={s.wrap}><Text role="alert" style={s.muted}>Class times could not be loaded.</Text><Pressable accessibilityRole="button" onPress={() => setAgain(n => n + 1)} style={s.button}><Text style={s.title}>Try again</Text></Pressable></View>;
  if (!ahead) return <ActivityIndicator accessibilityLabel="Loading class times" />;
  if (!ahead.length) return <Text style={s.muted}>{`No classes for ${childName} in the next ${DAYS} days.`}</Text>;
  return <View style={s.wrap}><Text style={s.muted}>{`Class times are in ${zoneName(timezone)}.`}</Text>{ahead.map(r => <View key={r.session_id} style={s.row}><Text style={s.title}>{r.batch_name}</Text><Text style={s.muted}>{classTimeLabel(r.starts_at, timezone)} · {r.workspace_name}</Text>{r.session_status === 'cancelled' && <Text style={s.title}>Cancelled</Text>}</View>)}</View>;
}
const s = StyleSheet.create({ wrap: { gap: 10 }, row: { gap: 3, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: c.border }, title: { fontSize: 13.5, fontWeight: '800', color: c.text }, muted: { fontSize: 13, lineHeight: 20, color: c.muted }, button: { minHeight: 44, alignSelf: 'flex-start', justifyContent: 'center', paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: c.border } });
