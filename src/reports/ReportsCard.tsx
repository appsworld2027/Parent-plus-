import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { localParts } from '../classes/model';
import { deliverFile } from '../settings/deliver';
import { PREVIEW_ROWS, REPORTS, csvForFile, toCsv, type Report, type ReportKey } from './reportRules';
import { loadReport } from './reportService';

// Reports (G6, RP-01..05): three reports, each with its definition, a preview, and a CSV the coach shares herself.
const Btn = ({ label, text, onPress, soft, disabled }: { label: string; text?: string; onPress: () => void; soft?: boolean; disabled?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{text ?? label}</Text></Pressable>;
export function ReportsCard({ academy, timezone, today, load, deliver = deliverFile }: { academy: string; timezone: string; today?: string; load?: (k: ReportKey) => Promise<Report>; deliver?: (name: string, content: string) => Promise<boolean> }) {
  const [key, setKey] = useState<ReportKey>('Attendance'), [rep, setRep] = useState<Report | null>(null), [failed, setFailed] = useState(false), [note, setNote] = useState('');
  const seq = useRef(0), day = today ?? localParts(new Date().toISOString(), timezone).date;
  const fetchIt = useCallback(async (k: ReportKey) => {
    const mine = ++seq.current; setRep(null); setFailed(false); setNote('');
    try { const r = await (load ? load(k) : supabase ? loadReport(supabase as never, k, academy, timezone, day) : Promise.reject(new Error('offline'))); if (mine === seq.current) setRep(r); }
    catch { if (mine === seq.current) setFailed(true); }
  }, [academy, timezone, day, load]);
  useEffect(() => { void fetchIt(key); }, [fetchIt, key]);
  const def = REPORTS.find(r => r.key === key)!.definition, data = rep ? rep.rows.slice(1) : [];
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Detailed reports & export</Text>
    <View style={s.wrap}>{REPORTS.map(r => <Btn key={r.key} label={`Show ${r.key} report`} text={r.key} soft={r.key !== key} onPress={() => setKey(r.key)} />)}</View>
    <Text style={s.small}>{def}</Text>
    {failed && <><Text accessibilityRole="alert" style={s.err}>This report could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void fetchIt(key); }} /></>}
    {!failed && !rep && <Text style={s.small}>Loading…</Text>}
    {rep && <>
      <Text style={s.small}>{Object.entries(rep.tally).map(([a, v]) => `${a} ${v}`).join(' · ') || 'No data'}</Text>
      <Text style={s.bold}>{data.length} records</Text>
      {data.slice(0, PREVIEW_ROWS).map((r, i) => <Text key={i} style={s.row}>{r.join(' · ')}</Text>)}
      {data.length > PREVIEW_ROWS && <Text style={s.small}>Showing the first {PREVIEW_ROWS}. The file has every row.</Text>}
      {!!note && <Text accessibilityRole="alert" style={s.small}>{note}</Text>}
      {data.length > 0 && <Btn label={`Share ${key} file`} onPress={() => { void deliver(`coach-plus-${key.toLowerCase()}-${day}.csv`, csvForFile(toCsv(rep.rows))).then(ok => setNote(ok ? 'File ready.' : 'Sharing is not available here. Nothing was changed.')); }} />}
    </>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700', marginTop: 8 }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, row: { color: c.text, marginTop: 4 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 6 },
  btn: { backgroundColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
