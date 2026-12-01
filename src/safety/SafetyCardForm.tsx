import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { checkSafetyCard } from './cardRules';
import { loadSafetyCard, saveSafetyCard } from './service';

// Structured safety card (prototype): emergency contact, who may pick up, recorded parent agreement. Owner only (the database refuses others).
export function SafetyCardForm({ studentId, readOnly = false, save = saveSafetyCard, load = loadSafetyCard }: { studentId: string; readOnly?: boolean; save?: typeof saveSafetyCard; load?: typeof loadSafetyCard }) {
  const [contact, setContact] = useState(''); const [pickup, setPickup] = useState(''); const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false); const [message, setMessage] = useState(''); const [bad, setBad] = useState(false);
  const [exists, setExists] = useState(false); const [loadFailed, setLoadFailed] = useState(false);
  useEffect(() => {
    let active = true; setLoadFailed(false); setExists(false);
    Promise.resolve().then(() => load(studentId)).then(card => { if (active && card) { setContact(card.contact); setPickup(card.pickup); setExists(true); } }).catch(() => { if (active) setLoadFailed(true); });
    return () => { active = false; };
  }, [studentId, load]);
  async function onSave() {
    const check = checkSafetyCard({ contact, pickup, consent: consent || exists });
    if (!check.ok) { setMessage(check.message); setBad(true); return; }
    setBusy(true); setMessage(''); setBad(false);
    try { await save(studentId, { contact: check.contact, pickup: check.pickup, consent: true }); setExists(true); setMessage('Safety card saved. Only you can see it.'); }
    catch (e) { setMessage((e as { code?: string } | null)?.code === '42501' ? 'You cannot change this card. Check you are signed in to the right academy.' : 'The safety card could not be saved. Your text is kept; try again.'); setBad(true); }
    finally { setBusy(false); }
  }
  return <View style={s.card}>
    <Text style={s.title}>Safety card</Text>
    <Text style={s.hint}>Private to you. Use only what the parent shares.</Text>
    <TextInput accessibilityLabel="Emergency contact" value={contact} onChangeText={t => { setContact(t); setMessage(''); }} placeholder="Name and phone" style={s.input} editable={!busy && !readOnly} />
    <TextInput accessibilityLabel="Who may pick up" value={pickup} onChangeText={t => { setPickup(t); setMessage(''); }} placeholder="e.g. Mother or grandmother" style={s.input} editable={!busy && !readOnly} />
    {exists && <Text style={s.hint}>Card saved. The parent’s agreement is already recorded.</Text>}
    {loadFailed && <Text accessibilityRole="alert" style={s.error}>The safety card could not load. Do not assume there is none: try again later.</Text>}
    {!exists && <Pressable accessibilityRole="checkbox" accessibilityLabel="Parent agreed to this being recorded" accessibilityState={{ checked: consent, disabled: readOnly }} disabled={readOnly || busy} onPress={() => { setConsent(v => !v); setMessage(''); }}>
      <Text style={s.hint}>{consent ? '☑' : '☐'} The parent agreed to this being recorded</Text></Pressable>}
    {!readOnly && <Pressable accessibilityRole="button" accessibilityLabel="Save safety card" accessibilityState={{ disabled: busy || loadFailed }} disabled={busy || loadFailed} onPress={() => { void onSave(); }} style={[s.button, (busy || loadFailed) && { opacity: 0.5 }]}><Text style={s.buttonText}>Save safety card</Text></Pressable>}
    {!!message && <Text accessibilityRole={bad ? 'alert' : undefined} accessibilityLiveRegion="polite" style={bad ? s.error : s.ok}>{message}</Text>}
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginBottom: 12 }, title: { color: c.text, fontWeight: '700' }, hint: { color: c.text, opacity: 0.7, marginTop: 6 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 8, color: c.text }, error: { color: '#B3261E', marginTop: 8 }, ok: { color: c.text, marginTop: 8 },
  button: { backgroundColor: c.text, borderRadius: 12, padding: 12, marginTop: 8, alignItems: 'center' }, buttonText: { color: c.surface, fontWeight: '700' },
});
