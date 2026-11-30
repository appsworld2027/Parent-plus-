import React, { useCallback, useEffect, useState } from 'react';
import { Linking, Pressable, Share, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { supabase } from '../auth/client';
import { deviceStorage } from '../deviceStorage';
import { whatsappLink } from '../observations/whatsapp';
import { addDismissed, checkinMessage, dismissKey, parseDismissed, visibleCheckins } from './streakRules';
import { loadCheckins, type CheckinRow } from './service';

// Kind check-in (G6, CK-01..05). A fact, never a prediction. Nothing is sent until the coach taps; only the coach sees this.
type Store = { get: (k: string) => Promise<string | null>; set: (k: string, v: string) => Promise<void> };
const defaultStore = (): Store => ({ get: k => Promise.resolve(deviceStorage.getItem(k)).then(v => v ?? null), set: async (k, v) => { await deviceStorage.setItem(k, v); } });
const Btn = ({ label, onPress, soft }: { label: string; onPress: () => void; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[s.btn, soft && s.soft]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
export function CheckinsCard({ academy, academyName, timezone, load, store, openLink = (u: string) => Linking.openURL(u), shareText = (m: string) => Share.share({ message: m }) }: {
  academy: string; academyName: string; timezone: string; load?: () => Promise<CheckinRow[]>; store?: Store; openLink?: (u: string) => unknown; shareText?: (m: string) => unknown;
}) {
  const st = store ?? defaultStore(), key = `checkins-dismissed:${academy}`;
  const [rows, setRows] = useState<CheckinRow[] | null>(null), [dismissed, setDismissed] = useState<string[]>([]), [failed, setFailed] = useState(false), [note, setNote] = useState('');
  const fetchAll = useCallback(async () => {
    try {
      const run = load ?? (() => supabase ? loadCheckins(supabase as never, academy, timezone) : Promise.reject(new Error('offline')));
      const [r, raw] = await Promise.all([run(), st.get(key).catch(() => null)]); setDismissed(parseDismissed(raw)); setRows(r); setFailed(false);
    } catch { setFailed(true); }
  }, [academy, timezone, load, key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { setRows(null); void fetchAll(); }, [fetchAll]);
  if (failed) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Worth a kind check-in</Text><Text accessibilityRole="alert" style={s.small}>Check-ins could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void fetchAll(); }} /></View>;
  if (!rows) return null;
  const shown = visibleCheckins(rows, dismissed); if (!shown.length && !note) return null;
  const dismiss = async (r: CheckinRow) => { const next = addDismissed(dismissed, dismissKey(r)); setDismissed(next); try { await st.set(key, JSON.stringify(next)); } catch { setNote('Hidden for now. It may return after you reopen the app.'); } };
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Worth a kind check-in</Text>
    <Text style={s.small}>Only a fact: missed the last 2 recorded classes. The app does not guess why or who will leave. Only you see this.</Text>
    {!!note && <Text accessibilityRole="alert" style={s.small}>{note}</Text>}
    {shown.map(r => { const msg = checkinMessage(academyName, r.name, r.batch), link = r.phone ? whatsappLink(r.phone, msg) : null;
      return <View key={dismissKey(r)} style={s.row}>
        <Text style={s.bold}>{r.name} · {r.batch}</Text><Text style={s.msg}>“{msg}”</Text>
        <View style={s.wrap}>
          {link ? <Btn label={`Open in WhatsApp for ${r.name}`} onPress={() => { Promise.resolve().then(() => openLink(link)).catch(() => setNote('Could not open WhatsApp. You can share the message instead.')); }} /> : <><Text style={s.small}>We have no WhatsApp number saved for this family. You can share the message instead.</Text><Btn label={`Share message for ${r.name}`} onPress={() => { Promise.resolve(shareText(msg)).catch(() => setNote('Sharing is not available here.')); }} /></>}
          <Btn label={`Dismiss for ${r.name}`} soft onPress={() => { void dismiss(r); }} />
        </View>
      </View>; })}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700' }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, msg: { color: c.text, marginTop: 4 }, row: { marginTop: 12 }, wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, alignItems: 'center' },
  btn: { backgroundColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
