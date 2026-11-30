import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { supabase } from '../auth/client';
import { localParts } from '../classes/model';
import { deliverFile } from '../settings/deliver';
import { REPORTS, toCsv, type ReportKey, type ReportResult } from './reportRules';
import { loadReport } from './reportService';

// Reports (G6, RP-01..05): three reports with a definition, a 40-row preview and a CSV share of every row.
const PREVIEW = 40;
const Btn = ({ label, text, onPress, soft }: { label: string; text?: string; onPress: () => void; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.btn, soft && s.soft]}><Text style={soft ? s.softText : s.btnText}>{text ?? label}</Text></Pressable>;
export function ReportsCard({ academy, timezone, today, load, deliver = (n: string, t: string) => deliverFile(n, t, 'text/csv') }: { academy: string; timezone: string; today?: string; load?: (k: ReportKey) => Promise<ReportResult>; deliver?: (n: string, t: string) => Promise<boolean> }) {
  const [key, setKey] = useState<ReportKey>('Attendance'), [data, setData] = useState<ReportResult | null>(null), [failed, setFailed] = useState(false), [msg, setMsg] = useState('');
  const seq = useRef(0), day = today ?? localParts(new Date().toISOString(), timezone).date;
  const fetchReport = useCallback(async (k: ReportKey) => {
    const mine = ++seq.current; setData(null); setFailed(false); setMsg('');
    try { const r = load ? await load(k) : supabase ? await loadReport(supabase as never, k, academy, timezone, day) : (() => { throw new Error('offline'); })(); if (mine === seq.current) setData(r); }
    catch { if (mine === seq.current) setFailed(true); }
  }, [academy, timezone, day, load]);
  useEffect(() => { void fetchReport(key); }, [key, fetchReport]);
  const def = REPORTS.find(r => r.key === key)!;
  const count = data ? Math.max(0, data.rows.length - 1) : 0;
  async function share() { if (!data) return; const ok = await deliver(`coach-plus-${key.toLowerCase()}-${day}.csv`, toCsv(data.rows)); setMsg(ok ? 'File ready.' : 'Sharing is not available here. Nothing was changed.'); }
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Reports</Text>
    <View style={s.wrap}>{REPORTS.map(r => <Btn key={r.key} label={`Show ${r.key} report`} text={r.key === key ? `✓ ${r.key}` : r.key} soft onPress={() => setKey(r.key)} />)}</View>
    <Text style={s.small}>{def.definition}</Text>
    {failed ? <><Text accessibilityRole="alert" style={s.err}>The report could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void fetchReport(key); }} /></>
      : !data ? <Text style={s.small}>Loading…</Text>
      : <>
        <Text style={s.bold}>{count} records</Text>
        {!count && <Text style={s.small}>No data</Text>}
        {Object.entries(data.tally).map(([k, v]) => <Text key={k} style={s.small}>{k}: {v}</Text>)}
        {data.rows.slice(1, PREVIEW + 1).map((r, i) => <Text key={i} style={s.small}>{r.join(' · ')}</Text>)}
        {count > PREVIEW && <Text style={s.small}>Showing the first {PREVIEW}. The file has every row.</Text>}
        {!!count && <Btn label={`Share ${key} file`} onPress={() => { void share(); }} />}
        {!!msg && <Text accessibilityRole="alert" style={s.small}>{msg}</Text>}
      </>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700', marginTop: 8 }, small: { color: c.text, opacity: 0.75, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  btn: { backgroundColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
