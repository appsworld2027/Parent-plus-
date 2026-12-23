import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { statusLabel } from './dataRequests';
import { useDataRequests, type DataRequestsProps } from './useDataRequests';

// Your data (G6, ST-01..04). The file is built from rows the coach can already read. A closure request only records; nothing is deleted.
const Btn = ({ label, onPress, soft, disabled }: { label: string; onPress: () => void; soft?: boolean; disabled?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
export function DataRequestsCard(props: DataRequestsProps) {
  const { open, closureStatus, confirm, setConfirm, busy, msg, err, download, close, closing } = useDataRequests(props);
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Your data</Text>
    <Text style={s.small}>Download your students, enrolments and batches. Closing your account is a verified request: history is kept as the retention note says and nothing is deleted by the tap.</Text>
    {!!msg && <Text accessibilityRole="alert" style={s.small}>{msg}</Text>}{!!err && <Text accessibilityRole="alert" style={s.err}>{err}</Text>}
    <Btn label="Download my data" disabled={busy} onPress={() => { void download(); }} />
    {closing ? <Text style={s.bold}>Account closure request: {statusLabel(closureStatus)}</Text>
      : confirm ? <><Text style={s.small}>This starts a verified request. It does not delete anything yet.</Text><Btn label="Confirm closure request" disabled={busy} onPress={() => { void close(); }} /><Btn label="Cancel" soft onPress={() => setConfirm(false)} /></>
      : <Btn label="Request account closure" soft disabled={busy || open === null} onPress={() => setConfirm(true)} />}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700', marginTop: 8 }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 },
  btn: { backgroundColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
