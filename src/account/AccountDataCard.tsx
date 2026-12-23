import React, { useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { useLook } from '../ui/v6/look';
import { paged } from '../reports/AcademyReportCard';
import { EXPORT_ORDER, EXPORT_TABLES, buildExport, readForExport, type RpcLike } from './rules';

// Settings: a full backup of your records as one file. Account closure lives in DataRequestsCard (account_requests, verified-state model;
// S-45 PROVISIONAL decision P28, G8 P96). The older closure-requests table is kept (additive only) but no screen writes it.
type Client = RpcLike & { from: (t: string) => any };
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
export const download = (filename: string, json: string): boolean => {
  try { if (Platform.OS !== 'web' || typeof document === 'undefined') return false; const url = URL.createObjectURL(new Blob([json], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); return true; } catch { return false; }
};
type Props = { academy: string; academyName: string; save?: (name: string, json: string) => boolean; client?: Client | null };
/** The engine, shared by this card and the V6 one (src/v6/extra/YourData.tsx). */
export function useAccountData({ academy, academyName, save = download, client = supabase as unknown as Client | null }: Props) {
  const { t: words } = useLook(), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [err, setErr] = useState('');
  async function exportData() {
    if (busy || !client) return; setBusy(true); setErr(''); setMsg('');
    try {
      const t: Record<string, unknown[]> = {}; for (const k of EXPORT_TABLES) t[k] = await readForExport(k, () => paged<any>((f, to) => { let q = client.from(k).select('*').eq('academy_id', academy); for (const col of EXPORT_ORDER[k]) q = q.order(col); return q.range(f, to); }));
      const file = buildExport(t, academyName, new Date()); setMsg(save(file.filename, file.json) ? words('yourdata.backup-saved', { file: file.filename }) : words('yourdata.backup-web-only'));
    } catch { setErr(words('yourdata.backup-failed')); } finally { setBusy(false); }
  }
  return { busy, msg, err, exportData };
}
export function AccountDataCard(props: Props) {
  const { busy, msg, err, exportData } = useAccountData(props);
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Full backup</Text>
    <Text style={s.small}>Download your students, contacts, classes, attendance and notes as one file you keep.</Text>
    <Btn label="Export my data" disabled={busy} onPress={() => { void exportData(); }} />
    {!!msg && <Text accessibilityRole="alert" style={s.small}>{msg}</Text>}{!!err && <Text accessibilityRole="alert" style={s.err}>{err}</Text>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: c.border }, title: { color: c.white, fontSize: 16, fontWeight: '700' }, bold: { color: c.white, fontWeight: '700', marginTop: 6 }, small: { color: c.muted, marginTop: 4, lineHeight: 18 }, err: { color: c.rose, marginTop: 8 },
  btn: { backgroundColor: c.white, borderRadius: 14, padding: 12, marginTop: 8, alignItems: 'center' }, btnText: { color: c.black, fontWeight: '800' }, soft: { backgroundColor: c.raised }, softText: { color: c.white, fontWeight: '800' } });
