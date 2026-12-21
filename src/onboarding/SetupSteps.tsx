// FB16 UX onboarding: the three step bodies. Presentational and controlled; SetupWizard owns state, saving and navigation.
import React, { useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';
import { EXPERTISE_OPTIONS } from './profile';
import { OTHER_SUBJECT, OTHER_SUBJECT_MAX, ROLE_OPTIONS, expertiseMax, type RoleKind } from './role';
import { ISD_OPTIONS, isdFor } from './phone';
import { FieldError } from './FieldError';
import { EditableBox } from '../ui/EditableBox';

export type SetupValues = {
  role: RoleKind | ''; owner: string; callName: string; gender: string; expertise: string[]; otherSubject: string; iso: string; phone: string;
  academy: string; finish: 'class' | 'students' | '';
};
export type SetupErrors = Partial<Record<'role' | 'name' | 'gender' | 'expertise' | 'phone' | 'academy' | 'finish' | 'link', string>>;
type Set = (patch: Partial<SetupValues>, touched?: 'academy') => void;

function Labelled({ label, value, onChange, max = 100, keyboard, autoComplete, error, hint, placeholder }: { label: string; value: string; onChange: (v: string) => void; max?: number; keyboard?: 'phone-pad'; autoComplete?: 'name' | 'nickname' | 'tel-national'; error?: string; hint?: string; placeholder?: string }) {
  return <View style={s.field}><Text style={s.label}>{label}</Text>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} maxLength={max} autoCorrect={false} keyboardType={keyboard ?? 'default'} autoComplete={autoComplete} placeholder={placeholder} placeholderTextColor={c.dim} style={s.input} />
    {!!hint && !error && <Text style={s.hint}>{hint}</Text>}<FieldError message={error} /></View>;
}
function Choice({ text, role, on, onPress, small, name }: { text: string; role: 'radio' | 'checkbox'; on: boolean; onPress: () => void; small?: boolean; name?: string }) {
  return <Pressable accessibilityRole={role} accessibilityLabel={name} accessibilityState={{ checked: on }} aria-checked={on} onPress={onPress} style={[s.chip, small && s.chipSmall, on && s.chipOn]}><Text style={[s.chipText, small && s.chipTextSmall, on && s.chipTextOn]}>{text}</Text></Pressable>;
}

export function ProfileStep({ v, set, errors, onPickSubject }: { v: SetupValues; set: Set; errors: SetupErrors; onPickSubject: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const isd = isdFor(v.iso);
  const max = expertiseMax(v.role);
  return <View style={s.stack}>
    <View style={s.field} accessibilityRole="radiogroup"><Text style={s.label}>I am</Text>
      <View style={s.rolesRow}>{ROLE_OPTIONS.map(o => <Choice key={o.kind} text={o.label} name={o.accessibleName} role="radio" on={v.role === o.kind} onPress={() => set({ role: o.kind })} small />)}</View><FieldError message={errors.role} /></View>
    <Labelled label="Your name" value={v.owner} onChange={owner => set({ owner })} max={100} autoComplete="name" error={errors.name} />
    <View style={s.field} accessibilityRole="radiogroup"><View style={s.inline}><Text style={s.label}>Gender</Text>
      <View style={s.row}>{(['M', 'F'] as const).map(g => <Choice key={g} text={g === 'M' ? 'Male' : 'Female'} role="radio" on={v.gender === g} onPress={() => set({ gender: g })} />)}</View></View><FieldError message={errors.gender} /></View>
    <View style={s.field}><Text style={s.label}>What do you teach? Choose {v.role === 'owner' || v.role === 'both' ? `1 to ${max}` : '1 to 3'}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator persistentScrollbar accessibilityLabel="Subjects" contentContainerStyle={s.grid} style={s.strip}>
        {EXPERTISE_OPTIONS.map(o => <Choice key={o.code} text={o.label} role="checkbox" on={v.expertise.includes(o.code)} onPress={() => onPickSubject(o.code)} small />)}
        <Choice text="Other" role="checkbox" on={v.expertise.includes(OTHER_SUBJECT)} onPress={() => onPickSubject(OTHER_SUBJECT)} small /></ScrollView>
      {v.expertise.includes(OTHER_SUBJECT) && <TextInput accessibilityLabel="Your subject" placeholder="Type your subject" value={v.otherSubject} onChangeText={otherSubject => set({ otherSubject })} maxLength={OTHER_SUBJECT_MAX} autoCorrect={false} placeholderTextColor={c.dim} style={s.input} />}
      <FieldError message={errors.expertise} /></View>
    <View style={s.field}><Text style={s.label}>Phone</Text>
      <View style={s.phoneRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Country code ${isd.dial} ${isd.label}`} onPress={() => setOpen(o => !o)} style={s.isd}><Text style={s.isdText}>{isd.label} {isd.dial} ▾</Text></Pressable>
        <TextInput accessibilityLabel="Phone number" value={v.phone} onChangeText={phone => set({ phone })} maxLength={20} autoCorrect={false} keyboardType="phone-pad" autoComplete="tel-national" style={[s.input, s.phoneInput]} /></View>
      {open && <View style={s.menu} accessibilityRole="menu">{ISD_OPTIONS.map(o => <Pressable key={o.iso} accessibilityRole="menuitem" onPress={() => { set({ iso: o.iso }); setOpen(false); }} style={s.menuItem}><Text style={s.menuText}>{o.label} {o.dial}</Text></Pressable>)}</View>}
      <FieldError message={errors.phone} /></View>
  </View>;
}

export function AcademyStep({ v, set, errors, suggestions, askName, linked, inviteFound, onLink }: { v: SetupValues; set: Set; errors: SetupErrors; suggestions: string[]; askName: boolean; linked: boolean; inviteFound: boolean; onLink: () => void }) {
  const box = useRef<React.ComponentRef<typeof TextInput>>(null);
  return <View style={s.stack}>
    {askName && <Labelled label="Your name" value={v.owner} onChange={owner => set({ owner })} max={100} autoComplete="name" error={errors.name} />}
    <View style={s.field}><Text style={s.label}>Your academy name</Text>
      <EditableBox value="" editLabel="Edit academy name" onEdit={() => box.current?.focus()}>
        <TextInput ref={box} accessibilityLabel="Your academy name" value={v.academy} onChangeText={academy => set({ academy }, 'academy')} maxLength={200} autoCorrect={false} placeholderTextColor={c.dim} style={s.bare} /></EditableBox>
      <FieldError message={errors.academy} />
      {suggestions.length > 0 && <View style={s.bubbles}>
        {suggestions.slice(0, 3).map(n => <Pressable key={n} accessibilityRole="button" accessibilityLabel={`Use ${n}`} onPress={() => set({ academy: n }, 'academy')} style={[s.bubble, v.academy === n && s.chipOn]}><Text style={[s.bubbleText, v.academy === n && s.chipTextOn]}>{n}</Text></Pressable>)}
        <Pressable accessibilityRole="button" accessibilityLabel="Write your own" onPress={() => { set({ academy: '' }, 'academy'); box.current?.focus(); }} style={s.bubble}><Text style={s.bubbleText}>Write your own</Text></Pressable></View>}</View>
    <View style={s.link}><Text style={s.label}>Do you also teach at an academy?</Text>
      {linked ? <Text style={s.ok}>Academy linked. You can continue.</Text> : <>
        <Text style={s.hint}>Got an invite on WhatsApp? Paste the whole WhatsApp message or just the link and we find it for you. No invite? Skip and continue with Next.</Text>
        {inviteFound && <Text style={s.ok}>Invite found. Tap below to review it.</Text>}
        <Pressable accessibilityRole="button" onPress={onLink} style={s.soft}><Text style={s.softText}>Join an academy with an invite</Text></Pressable></>}
      <FieldError message={errors.link} /></View>
  </View>;
}

export function ClassesStep({ v, set, errors }: { v: SetupValues; set: Set; errors: SetupErrors }) {
  const card = (kind: 'class' | 'students', title: string) => <Pressable key={kind} accessibilityRole="radio" accessibilityState={{ checked: v.finish === kind }} aria-checked={v.finish === kind} accessibilityLabel={title} onPress={() => set({ finish: kind })} style={[s.card, v.finish === kind && s.cardOn]}>
    <Text style={[s.cardTitle, v.finish === kind && s.chipTextOn]}>{title}</Text></Pressable>;
  return <View style={s.stack}>
    <View style={s.field} accessibilityRole="radiogroup">{card('class', 'Add a class')}{card('students', 'Add students')}<FieldError message={errors.finish} /></View>
  </View>;
}
const s = StyleSheet.create({
  stack: { gap: 8 }, field: { gap: 4 }, row: { flexDirection: 'row', gap: 8 }, inline: { flexDirection: 'row', alignItems: 'center', gap: 12, flexWrap: 'wrap' }, strip: { paddingBottom: 6 }, rolesRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { color: c.muted, fontSize: 12, fontWeight: prototypeWeight(750) }, hint: { color: c.muted, fontSize: 11.5, lineHeight: 16 }, ok: { color: c.sky, fontSize: 12.5, fontWeight: '700' },
  bare: { color: c.white, fontSize: 13, minHeight: 30, padding: 0 },
  input: { borderWidth: 1, borderColor: c.border, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 11, minHeight: 38, fontSize: 13, color: c.white, backgroundColor: c.raised },
  chip: { minHeight: 40, paddingHorizontal: 18, borderRadius: 12, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised, justifyContent: 'center' },
  chipSmall: { minHeight: 34, paddingHorizontal: 11, borderRadius: 10 }, chipOn: { backgroundColor: c.white, borderColor: c.white },
  chipText: { color: c.white, fontSize: 13, fontWeight: '700' }, chipTextSmall: { fontSize: 12 }, chipTextOn: { color: c.black },
  grid: { flexDirection: 'column', flexWrap: 'wrap', height: 76, gap: 8, alignContent: 'flex-start' },
  phoneRow: { flexDirection: 'row', gap: 8 }, phoneInput: { flex: 1 }, isd: { minHeight: 40, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised, justifyContent: 'center' }, isdText: { color: c.white, fontSize: 13, fontWeight: '700' },
  menu: { borderWidth: 1, borderColor: c.border, borderRadius: 10, backgroundColor: c.surface, maxHeight: 180, overflow: 'hidden' }, menuItem: { paddingVertical: 9, paddingHorizontal: 12 }, menuText: { color: c.white, fontSize: 13 },
  bubbles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 }, bubble: { paddingVertical: 6, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised }, bubbleText: { color: c.white, fontSize: 12.5, fontWeight: '600' },
  link: { gap: 6, paddingTop: 6, borderTopWidth: 1, borderTopColor: c.border }, soft: { minHeight: 40, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: c.raised, borderWidth: 1, borderColor: c.border }, softText: { color: c.white, fontWeight: '800', fontSize: 13 },
  card: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised, gap: 2, marginBottom: 8 }, cardOn: { backgroundColor: c.white, borderColor: c.white }, cardTitle: { color: c.white, fontSize: 15, fontWeight: '800' }, cardBodyOn: { color: '#333' },
});
