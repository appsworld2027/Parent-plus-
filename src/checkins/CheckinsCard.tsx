import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { deviceStorage } from '../deviceStorage';
import { addDismissed, checkinMessage, dismissKey, parseDismissed, visibleCheckins } from './streakRules';
import { loadCheckins, type CheckinRow } from './service';
import { sendCheckIn } from './rules';
import { serverDismissals, type DismissRemote } from './serverDismissals';

// Kind check-in (G6, CK-01..05). A fact, never a prediction. Nothing is sent until the coach taps; only the coach sees this.
type Store = { get: (k: string) => Promise<string | null>; set: (k: string, v: string) => Promise<void> };
const defaultStore = (): Store => ({ get: k => Promise.resolve(deviceStorage.getItem(k)).then(v => v ?? null), set: async (k, v) => { await deviceStorage.setItem(k, v); } });
// `describedBy`: id of the text that names the child, so each identical "Send in Parent Plus" button is announced with its child (G4 review P85).
const Btn = ({ label, onPress, soft, hint, describedBy }: { label: string; onPress: () => void; soft?: boolean; hint?: string; describedBy?: string }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityHint={hint} {...(describedBy ? { 'aria-describedby': describedBy } as object : {})} onPress={onPress} style={[s.btn, soft && s.soft]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
type SendResult = { ok: true } | { ok: false; reason: string };
// Default in-app send: finds the child's active parent link, then sends the shown text through the family thread (never WhatsApp, no phone read).
async function sendInApp(academy: string, r: CheckinRow, text: string): Promise<SendResult> {
  if (!supabase) return { ok: false, reason: 'Not available right now.' };
  try {
    const q = await (supabase as never as { from: (t: string) => any }).from('parent_coach_links').select('id,active').eq('academy_id', academy).eq('student_id', r.studentId).eq('active', true).order('linked_at', { ascending: false }).limit(1).maybeSingle();
    if (q.error) throw q.error; if (!q.data?.id) return { ok: false, reason: `${r.name}'s family is not connected yet, so nothing was sent.` };
    return await sendCheckIn(supabase as never, q.data.id as string, text);
  } catch { return { ok: false, reason: 'Could not send the check-in. Nothing was sent.' }; }
}
export function CheckinsCard({ academy, academyName, timezone, load, store, send, remote }: {
  academy: string; academyName: string; timezone: string; load?: () => Promise<CheckinRow[]>; store?: Store; send?: (r: CheckinRow, text: string) => Promise<SendResult>; remote?: DismissRemote;
}) {
  const st = store ?? defaultStore(), srv = remote ?? serverDismissals, key = `checkins-dismissed:${academy}`;
  const [rows, setRows] = useState<CheckinRow[] | null>(null), [dismissed, setDismissed] = useState<string[]>([]), [failed, setFailed] = useState(false), [note, setNote] = useState(''), [sending, setSending] = useState<string | null>(null);
  const fetchAll = useCallback(async () => {
    try {
      const run = load ?? (() => supabase ? loadCheckins(supabase as never, academy, timezone) : Promise.reject(new Error('offline')));
      // QA-DEF-2502: server dismissals (every device) merged with this device's list; a failed server read only loses the merge.
      const [r, raw, kept] = await Promise.all([run(), st.get(key).catch(() => null), srv.list(academy).catch(() => [] as string[])]);
      setDismissed(kept.reduce(addDismissed, parseDismissed(raw))); setRows(r); setFailed(false);
    } catch { setFailed(true); }
  }, [academy, timezone, load, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setRows(null); void fetchAll(); }, [fetchAll]);
  if (failed) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Worth a kind check-in</Text><Text accessibilityRole="alert" style={s.small}>Check-ins could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void fetchAll(); }} /></View>;
  if (!rows) return null;
  const shown = visibleCheckins(rows, dismissed); if (!shown.length && !note) return null;
  const dismiss = async (r: CheckinRow) => {
    const next = addDismissed(dismissed, dismissKey(r)); setDismissed(next);
    const [onServer, onDevice] = await Promise.all([srv.dismiss(academy, r).then(() => true, () => false), st.set(key, JSON.stringify(next)).then(() => true, () => false)]);
    if (!onServer && !onDevice) setNote('Hidden for now. It may return after you reopen the app.');
  };
  const sendOne = async (r: CheckinRow, msg: string) => {
    if (sending) return; setSending(dismissKey(r)); setNote('');
    const res = await (send ?? ((x, t) => sendInApp(academy, x, t)))(r, msg); setSending(null);
    if (res.ok) { setNote(`Check-in sent to ${r.name}'s family in Parent Plus.`); await dismiss(r); } else setNote(res.reason);
  };
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Worth a kind check-in</Text>
    <Text style={s.small}>Only a fact: missed the last 2 recorded classes. The app does not guess why or who will leave. Only you see this.</Text>
    {!!note && <Text accessibilityRole="alert" style={s.small}>{note}</Text>}
    {shown.map(r => { const msg = checkinMessage(academyName, r.name, r.batch);
      return <View key={dismissKey(r)} style={s.row}>
        <Text nativeID={`checkin-${dismissKey(r)}`} style={s.bold}>{r.name} · {r.batch}</Text><Text style={s.msg}>“{msg}”</Text>
        <View style={s.wrap}>
          <Text style={s.small}>This check-in names a child, so it stays inside the app and is not sent by WhatsApp.</Text>
          <Btn label="Send in Parent Plus" hint={`Sends this check-in to ${r.name}'s family in the app`} describedBy={`checkin-${dismissKey(r)}`} onPress={() => { void sendOne(r, msg); }} />
          <Btn label={`Dismiss for ${r.name}`} soft onPress={() => { void dismiss(r); }} />
        </View>
      </View>; })}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700' }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, msg: { color: c.text, marginTop: 4 }, row: { marginTop: 12 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  btn: { backgroundColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
