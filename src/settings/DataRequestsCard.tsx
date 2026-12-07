import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { localParts } from '../classes/model';
import { pagedRows } from '../reports/data';
import { deliverFile } from './deliver';
import { buildDataFile, requestAction, statusLabel, type Kind, type RpcLike } from './dataRequests';

// Your data (G6, ST-01..04). The file is built from rows the coach can already read. A closure request only records; nothing is deleted.
type Client = RpcLike & { from: (t: string) => unknown };
type Data = { students: unknown[]; enrolments: unknown[]; batches: unknown[] };
const Btn = ({ label, onPress, soft, disabled }: { label: string; onPress: () => void; soft?: boolean; disabled?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
export function DataRequestsCard({ academy, academyName, timezone, today, client = supabase as unknown as Client | null, loadData, loadOpen, deliver = deliverFile }: {
  academy: string; academyName: string; timezone: string; today?: string; client?: Client | null; loadData?: () => Promise<Data>; loadOpen?: () => Promise<Kind[]>; deliver?: (n: string, c: string, mime?: string) => Promise<boolean>;
}) {
  const [open, setOpen] = useState<Kind[] | null>(null), [closureStatus, setClosureStatus] = useState('received'), [confirm, setConfirm] = useState(false), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [err, setErr] = useState('');
  const lock = useRef(false), day = today ?? localParts(new Date().toISOString(), timezone).date;
  const refresh = useCallback(async () => {
    try {
      if (loadOpen) { setOpen(await loadOpen()); return; }
      if (!client) { setOpen([]); return; }
      const r = await pagedRows<{ kind: Kind; status?: string }>(client as never, 'account_requests', 'id,kind,status', academy); setOpen(r.map(x => x.kind)); setClosureStatus(r.find(x => x.kind === 'closure')?.status ?? 'received');
    } catch { setOpen([]); }
  }, [academy, client, loadOpen]);
  useEffect(() => { void refresh(); }, [refresh]);
  async function guarded(fn: () => Promise<void>) { if (lock.current) return; lock.current = true; setBusy(true); setErr(''); setMsg(''); try { await fn(); } finally { lock.current = false; setBusy(false); } }
  const download = () => guarded(async () => {
    let d: Data; try { d = loadData ? await loadData() : client ? { students: await pagedRows(client as never, 'students', 'id,name,age_years,archived_at', academy), enrolments: await pagedRows(client as never, 'enrolments', 'id,student_id,batch_id,starts_on,ends_on', academy), batches: await pagedRows(client as never, 'batches', 'id,name', academy) } : (() => { throw new Error('offline'); })(); }
    catch { setErr('Your data could not be loaded. Nothing was changed.'); return; }
    const f = buildDataFile(academyName, day, d);
    if (!(await deliver(f.name, f.content, 'application/json'))) { setErr('Sharing is not available here. Nothing was changed.'); return; }
    const rec = await requestAction(client, academy, 'export'); setMsg(`Your data file is ready. It holds your students, enrolments and batches; it does not include contacts, fees or attendance.${rec.ok ? '' : ' The request could not be recorded.'}`); if (rec.ok) await refresh();
  });
  const close = () => guarded(async () => {
    const r = await requestAction(client, academy, 'closure'); setConfirm(false);
    if (!r.ok) { setErr(r.reason); return; } setMsg(r.already ? 'You already have an open closure request.' : 'Closure request received. Nothing is deleted yet.'); await refresh();
  });
  const closing = open?.includes('closure');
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
