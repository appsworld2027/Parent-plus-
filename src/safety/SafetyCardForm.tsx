import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import type { loadSafetyCard, saveSafetyCard } from './service';
import { useLook } from '../ui/v6/look';
import { useSafetyCard } from './useSafetyCard';

// Structured safety card (prototype): emergency contact, who may pick up, no parent-agreement tick (K5, 1 Dec 2026). Owner only (the database refuses others).
export function SafetyCardForm({ studentId, readOnly = false, save, load }: { studentId: string; readOnly?: boolean; save?: typeof saveSafetyCard; load?: typeof loadSafetyCard }) {
  const { t } = useLook(), { contact, pickup, busy, message, bad, exists, differs, loadFailed, locked, onSave, typeContact, typePickup } = useSafetyCard({ studentId, save, load });
  return <View style={s.card}>
    <Text style={s.title}>Safety card</Text>
    <Text style={s.hint}>Private to you. Use only what the parent shares.</Text>
    <TextInput accessibilityLabel="Emergency contact" value={contact} onChangeText={typeContact} placeholder="Name and phone" style={s.input} editable={!busy && !locked && !readOnly} />
    <TextInput accessibilityLabel="Who may pick up" value={pickup} onChangeText={typePickup} placeholder="e.g. Mother or grandmother" style={s.input} editable={!busy && !locked && !readOnly} />
    {exists && <Text style={s.hint}>Card saved.</Text>}
    {loadFailed && <Text accessibilityRole="alert" style={s.error}>The safety card could not load. Do not assume there is none: try again later.</Text>}
    {!readOnly && <Pressable accessibilityRole="button" accessibilityLabel="Save safety card" accessibilityState={{ disabled: busy || locked }} disabled={busy || locked} onPress={() => { void onSave(); }} style={[s.button, (busy || locked) && { opacity: 0.5 }]}><Text style={s.buttonText}>Save safety card</Text></Pressable>}
    {!!message && <Text accessibilityRole={bad ? 'alert' : undefined} accessibilityLiveRegion="polite" style={bad ? s.error : s.ok}>{message}</Text>}
    {differs.map(d => <View key={d.field} style={s.choice}>
      <Text style={s.title}>{d.label}</Text>
      <Text style={s.ok}>{t('safety_card.on-card')} {d.onCard || t('safety_card.nothing')}</Text><Text style={s.ok}>{t('safety_card.typed')} {d.typed || t('safety_card.nothing')}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={t('safety_card.use-card-for', { field: d.label })} onPress={d.useCard} style={s.pick}><Text style={s.title}>{t('safety_card.use-card')}</Text></Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={t('safety_card.use-typed-for', { field: d.label })} onPress={d.useTyped} style={s.pick}><Text style={s.title}>{t('safety_card.use-typed')}</Text></Pressable>
    </View>)}
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginBottom: 12 }, title: { color: c.text, fontWeight: '700' }, hint: { color: c.text, opacity: 0.7, marginTop: 6 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 8, color: c.text }, error: { color: '#B3261E', marginTop: 8 }, ok: { color: c.text, marginTop: 8 },
  button: { backgroundColor: c.text, borderRadius: 12, padding: 12, marginTop: 8, alignItems: 'center' }, buttonText: { color: c.surface, fontWeight: '700' },
  choice: { marginTop: 12 }, pick: { borderWidth: 1, borderColor: '#999', borderRadius: 12, minHeight: 44, padding: 10, marginTop: 8, alignItems: 'center', justifyContent: 'center' },
});
