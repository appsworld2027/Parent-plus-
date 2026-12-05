import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { checkRentalEnd, saveRentalEnd, type RpcLike } from './rentalEnd';
import { rentalWarning } from './venueWarnings';

// Rental end field for the venue note (S-36). Owner-only write (the database enforces it). Mounted under the venue note by the venue card; this file owns no shell code.
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
export function RentalEndField({ batch, initial, today, client = supabase as unknown as RpcLike | null }: { batch: string; initial: string | null; today: string; client?: RpcLike | null }) {
  const [value, setValue] = useState(initial ?? ''), [saved, setSaved] = useState<string | null>(initial), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState('');
  const lock = useRef(false);
  async function save(clear: boolean) {
    if (busy || lock.current) return; setError(''); setNotice('');
    const k = clear ? { ok: true as const, value: null } : checkRentalEnd(value); if (!k.ok) { setError(k.reason); return; }
    lock.current = true; setBusy(true);
    try { const r = await saveRentalEnd(client, batch, k.value); if (r.ok) { setSaved(k.value); if (clear) setValue(''); setNotice(k.value ? 'Rental end saved.' : 'Rental end cleared.'); } else setError(r.reason); } finally { lock.current = false; setBusy(false); }
  }
  const w = rentalWarning(saved, today);
  return <View style={s.box}>
    <Text style={s.label}>Rental end date (optional)</Text>
    <TextInput accessibilityLabel="Rental end date" value={value} onChangeText={v => { setValue(v); setNotice(''); setError(''); }} placeholder="YYYY-MM-DD" placeholderTextColor={c.muted} style={s.input} />
    {!!w.text && <Text accessibilityLiveRegion="polite" style={w.level === 'ended' ? s.err : s.warn}>{w.text}</Text>}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    {!!notice && <Text accessibilityLiveRegion="polite" style={s.ok}>{notice}</Text>}
    <View style={s.line}><Btn label="Save rental end" disabled={busy} onPress={() => { void save(false); }} /><Btn label="Clear rental end" soft disabled={busy} onPress={() => { void save(true); }} /></View>
  </View>;
}
const s = StyleSheet.create({
  box: { gap: 8, marginTop: 8 }, label: { fontSize: 13, fontWeight: '700', color: c.text }, line: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, color: c.text, minHeight: 44 },
  warn: { color: c.tangerine, fontSize: 13, lineHeight: 19 }, err: { color: c.rose, fontSize: 13, lineHeight: 19 }, ok: { color: c.mint, fontSize: 13, lineHeight: 19 },
  btn: { backgroundColor: c.text, minHeight: 44, borderRadius: 12, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center' }, btnText: { color: c.surface, fontWeight: '700' },
  soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' },
});
