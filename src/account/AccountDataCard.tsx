import React, { useCallback, useEffect, useState } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { supabase } from '../auth/client';
import { paged } from '../reports/AcademyReportCard';
import { EXPORT_ORDER, EXPORT_TABLES, buildExport, cancelClosure, requestClosure, type RpcLike } from './rules';

// Settings: download your records, and ask to close the account. Closing is a request that deletes nothing and can be cancelled.
type Client = RpcLike & { from: (t: string) => any };
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
export const download = (filename: string, json: string): boolean => {
  try { if (Platform.OS !== 'web' || typeof document === 'undefined') return false; const url = URL.createObjectURL(new Blob([json], { type: 'application/json' })); const a = document.createElement('a'); a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url); return true; } catch { return false; }
};
export function AccountDataCard({ academy, academyName, save = download, client = supabase as unknown as Client | null }: { academy: string; academyName: string; save?: (name: string, json: string) => boolean; client?: Client | null }) {
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [err, setErr] = useState(''), [open, setOpen] = useState<boolean | null>(null), [asking, setAsking] = useState(false);
  const loadClosure = useCallback(async () => { try { const r = await client!.from('account_closure_requests').select('id').eq('academy_id', academy).is('cancelled_at', null).limit(1); if (r.error) throw r.error; setOpen(!!(r.data ?? []).length); } catch { setOpen(null); } }, [academy, client]);
  useEffect(() => { if (client) void loadClosure(); }, [client, loadClosure]);
  async function exportData() {
    if (busy || !client) return; setBusy(true); setErr(''); setMsg('');
    try {
      const t: Record<string, unknown[]> = {}; for (const k of EXPORT_TABLES) t[k] = await paged<any>((f, to) => { let q = client.from(k).select('*').eq('academy_id', academy); for (const col of EXPORT_ORDER[k]) q = q.order(col); return q.range(f, to); });
      const file = buildExport(t, academyName, new Date()); setMsg(save(file.filename, file.json) ? `Saved ${file.filename}.` : 'Download works in the web app. Open Parent Plus in your browser to save the file.');
    } catch { setErr('The export could not be built. Nothing was changed. Try again.'); } finally { setBusy(false); }
  }
  async function closure(fn: typeof requestClosure) {
    if (busy) return; setBusy(true); setErr(''); const r = await fn(client, academy); setAsking(false);
    if (r.ok) { setMsg(fn === requestClosure ? 'Closure requested. Nothing was deleted.' : 'Closure request cancelled.'); await loadClosure(); } else setErr(r.reason); setBusy(false);
  }
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Your data</Text>
    <Text style={s.small}>Download your students, classes, attendance and notes as one file you keep.</Text>
    <Btn label="Export my data" disabled={busy} onPress={() => { void exportData(); }} />
    <Text accessibilityRole="header" style={[s.title, { marginTop: 16 }]}>Close my account</Text>
    <Text style={s.small}>This records your request. Nothing is deleted when you tap it, your records are kept so you can change your mind, and you can cancel any time.</Text>
    {open ? <><Text style={s.bold}>Closure requested.</Text><Btn label="Cancel closure request" soft disabled={busy} onPress={() => { void closure(cancelClosure); }} /></>
      : asking ? <><Text style={s.small}>Request closure of {academyName}?</Text><Btn label="Yes, request closure" disabled={busy} onPress={() => { void closure(requestClosure); }} /><Btn label="Keep my account" soft onPress={() => setAsking(false)} /></>
      : <Btn label="Request account closure" soft disabled={busy} onPress={() => setAsking(true)} />}
    {!!msg && <Text accessibilityRole="alert" style={s.small}>{msg}</Text>}{!!err && <Text accessibilityRole="alert" style={s.err}>{err}</Text>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 18, padding: 14, borderWidth: 1, borderColor: c.border }, title: { color: c.white, fontSize: 16, fontWeight: '700' }, bold: { color: c.white, fontWeight: '700', marginTop: 6 }, small: { color: c.muted, marginTop: 4, lineHeight: 18 }, err: { color: c.rose, marginTop: 8 },
  btn: { backgroundColor: c.white, borderRadius: 14, padding: 12, marginTop: 8, alignItems: 'center' }, btnText: { color: c.black, fontWeight: '800' }, soft: { backgroundColor: c.raised }, softText: { color: c.white, fontWeight: '800' } });
