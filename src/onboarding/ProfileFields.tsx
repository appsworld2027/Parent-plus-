// FB16 S3 PR 2 (CP-A5, CP-B1): the lean profile fields of first-run setup. Presentational and controlled: AuthGate's AcademySetup owns state and saving.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';
import { EXPERTISE_OPTIONS, GENDER_PURPOSE_NOTE, type ProfileResult } from './profile';

export type SetupValues = { owner: string; gender: string; expertise: string[]; phone: string; academy: string; className: string; batchName: string };
type Errors = Partial<Record<'name' | 'gender' | 'expertise' | 'phone', string>>;

function Labelled({ label, value, onChange, max = 100, keyboard }: { label: string; value: string; onChange: (v: string) => void; max?: number; keyboard?: 'phone-pad' }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} maxLength={max} autoCorrect={false} keyboardType={keyboard ?? 'default'} style={s.input} /></View>;
}
function Chip({ text, role, on, onPress }: { text: string; role: 'radio' | 'checkbox'; on: boolean; onPress: () => void }) {
  return <Pressable accessibilityRole={role} accessibilityState={{ checked: on }} onPress={onPress} style={[s.chip, on && s.chipOn]}><Text style={[s.chipText, on && s.chipTextOn]}>{text}</Text></Pressable>;
}
export function ProfileFields({ v, set, errors, location, onLocation, step = 'profile' }: { step?: 'profile' | 'workspace'; v: SetupValues; set: (patch: Partial<SetupValues>, touched?: 'academy' | 'className' | 'batchName') => void; errors: Errors; location: 'idle' | 'on' | 'off'; onLocation: () => void }) {
  const toggle = (code: string) => set({ expertise: v.expertise.includes(code) ? v.expertise.filter(x => x !== code) : [...v.expertise, code] });
  return <>
    <Labelled label="Your name" value={v.owner} onChange={owner => set({ owner })} max={200} />
    {!!errors.name && <Text style={s.error}>{errors.name}</Text>}
    {step === 'profile' && <>
    <View style={s.field} accessibilityRole="radiogroup"><Text style={s.label}>Gender</Text>
      <View style={s.row}>{(['M', 'F'] as const).map(g => <Chip key={g} text={g} role="radio" on={v.gender === g} onPress={() => set({ gender: g })} />)}</View>
      <Text style={s.hint}>{GENDER_PURPOSE_NOTE}</Text>{!!errors.gender && <Text style={s.error}>{errors.gender}</Text>}</View>
    <View style={s.field}><Text style={s.label}>What do you teach? Choose all that apply</Text>
      <View style={s.row}>{EXPERTISE_OPTIONS.map(o => <Chip key={o.code} text={o.label} role="checkbox" on={v.expertise.includes(o.code)} onPress={() => toggle(o.code)} />)}</View>
      {!!errors.expertise && <Text style={s.error}>{errors.expertise}</Text>}</View>
    <Labelled label="Phone (optional)" value={v.phone} onChange={phone => set({ phone })} max={20} keyboard="phone-pad" />
    {!!errors.phone && <Text style={s.error}>{errors.phone}</Text>}
    <View style={s.field}><Text style={s.hint}>Only if you tap the button, we use your location to suggest your area. You can skip this.</Text>
      <Pressable accessibilityRole="button" onPress={onLocation} style={[s.button, s.soft]}><Text style={s.buttonLabel}>Use my location</Text></Pressable>
      {location === 'on' && <Text style={s.hint}>Location added.</Text>}{location === 'off' && <Text style={s.hint}>Location is off. You can continue without it.</Text>}</View>
    </>}
    {step === 'workspace' && <Text style={s.hint}>Your profile is saved. One more step: name your academy.</Text>}
    <Labelled label="Academy name" value={v.academy} onChange={academy => set({ academy }, 'academy')} max={200} />
    <Labelled label="Class name" value={v.className} onChange={className => set({ className }, 'className')} />
    <Labelled label="Batch name" value={v.batchName} onChange={batchName => set({ batchName }, 'batchName')} />
    <Text style={s.hint}>We suggest these from what you teach. Change them if you like.</Text>
  </>;
}
export type { ProfileResult };
const s = StyleSheet.create({
  field: { gap: 7 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { color: c.muted, fontSize: 12, fontWeight: prototypeWeight(750) },
  input: { borderWidth: 1, borderColor: c.border, borderRadius: 12, paddingVertical: 10, paddingHorizontal: 11, minHeight: 44, fontSize: 13, color: c.white, backgroundColor: c.raised },
  chip: { minHeight: 44, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' },
  chipOn: { backgroundColor: c.white }, chipText: { color: c.white, fontSize: 13, fontWeight: '700' }, chipTextOn: { color: c.black },
  hint: { color: c.muted, fontSize: 11.5, lineHeight: 17 }, error: { color: c.rose, backgroundColor: c.raised, padding: 12, borderRadius: 14, lineHeight: 19 },
  button: { minHeight: 44, paddingVertical: 13, paddingHorizontal: 16, borderRadius: 14, alignItems: 'center', justifyContent: 'center' }, soft: { backgroundColor: c.raised }, buttonLabel: { color: c.white, fontWeight: '800', fontSize: 13.5 },
});
