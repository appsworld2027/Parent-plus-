// Onboarding v2 W3: the step bodies. Presentational and controlled; SetupWizard owns state, saving and navigation.
// Step 1 (A1-A5, R07-R11): role control, name, display name, gender pills, one wrapped subject grid, phone.
// Step 2 (A8, A9): academy name with clear (x), suggestions; the inline "another academy" section is LinkAcademy.tsx (A10).
// Step 3 is the launchpad lane's: the wizard mounts its slot; ClassesStep below is the fallback until that lane is wired.
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';
import { EXPERTISE_OPTIONS } from './profile';
import { OTHER_SUBJECT, ROLE_LABEL, ROLE_OPTIONS, expertiseMax, type RoleKind } from './role';
import { ISD_OPTIONS, isdFor } from './phone';
import { FieldError, fieldA11y } from './FieldError';
import { ACADEMY_NAME_MAX, OTHER_SUBJECT_MAX_CHARS, firstNameFor } from './academyNaming';
import { DISPLAY_NAME_MAX } from './wizard';
import { LinkAcademy, type LinkAcademyProps } from './LinkAcademy';

export type SetupValues = {
  role: RoleKind | ''; owner: string; callName: string; gender: '' | 'M' | 'F' | 'X'; expertise: string[]; otherSubject: string; iso: string; phone: string;
  academy: string; finish: 'class' | 'students' | '';
};
export type SetupErrors = Partial<Record<'role' | 'name' | 'gender' | 'expertise' | 'phone' | 'academy' | 'finish' | 'link', string>>;
type Set = (patch: Partial<SetupValues>, touched?: 'academy') => void;
export type Touch = (field: 'role' | 'name' | 'expertise' | 'phone' | 'academy') => void;

function Field({ id, label, value, onChange, onBlur, max = 100, keyboard, autoComplete, error, placeholder }: { id: string; label: string; value: string; onChange: (v: string) => void; onBlur?: () => void; max?: number; keyboard?: 'phone-pad'; autoComplete?: 'name' | 'nickname' | 'tel-national'; error?: string; placeholder?: string }) {
  const errId = `err-${id}`;
  return <View style={s.field}><Text style={s.label}>{label}</Text>
    <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} onBlur={onBlur} maxLength={max} autoCorrect={false} keyboardType={keyboard ?? 'default'} autoComplete={autoComplete} placeholder={placeholder} placeholderTextColor={c.dim} style={s.input} {...fieldA11y(errId, error)} />
    <FieldError id={errId} message={error} /></View>;
}
function Pill({ text, role, on, onPress, name, disabled, check }: { text: string; role: 'radio' | 'checkbox'; on: boolean; onPress: () => void; name?: string; disabled?: boolean; check?: boolean }) {
  return <Pressable accessibilityRole={role} accessibilityLabel={name ?? text} accessibilityState={{ checked: on, disabled: !!disabled }} aria-checked={on} disabled={!!disabled} onPress={onPress} style={[s.chip, on && s.chipOn, disabled && s.chipDim]}>
    {check && on ? <Text aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[s.tick, s.chipTextOn]}>✓</Text> : null}
    <Text style={[s.chipText, on && s.chipTextOn]}>{text}</Text></Pressable>;
}

export function ProfileStep({ v, set, errors, touch, onPickSubject }: { v: SetupValues; set: Set; errors: SetupErrors; touch: Touch; onPickSubject: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const isd = isdFor(v.iso);
  const max = expertiseMax(v.role);
  const full = v.expertise.length >= max;
  const other = v.expertise.includes(OTHER_SUBJECT);
  const first = firstNameFor(v.owner) || 'Priya';
  return <View style={s.stack}>
    <View style={s.field}><Text style={s.label}>{ROLE_LABEL}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={ROLE_LABEL} style={s.segments}>
        {ROLE_OPTIONS.map((o, i) => <Pressable key={o.kind} accessibilityRole="radio" accessibilityLabel={o.accessibleName} accessibilityState={{ checked: v.role === o.kind }} aria-checked={v.role === o.kind}
          onPress={() => { set({ role: o.kind }); touch('role'); }} style={[s.seg, i > 0 && s.segDivider, v.role === o.kind && s.segOn]}>
          <Text numberOfLines={2} style={[s.segText, v.role === o.kind && s.chipTextOn]}>{o.label}</Text></Pressable>)}
      </View><FieldError id="err-role" message={errors.role} /></View>
    <Field id="name" label="Your name" value={v.owner} onChange={owner => set({ owner })} onBlur={() => touch('name')} max={100} autoComplete="name" error={errors.name} />
    <Field id="callName" label="Display name (optional)" value={v.callName} onChange={callName => set({ callName })} max={DISPLAY_NAME_MAX} autoComplete="nickname" placeholder={`e.g. Coach ${first}`} />
    <View style={s.field}><Text style={s.label}>Gender (optional)</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel="Gender (optional)" style={s.row}>
        {([['M', 'Male'], ['F', 'Female'], ['X', 'Prefer not to say']] as const).map(([g, t]) => <Pill key={g} text={t} role="radio" on={v.gender === g} onPress={() => set({ gender: v.gender === g ? '' : g })} />)}
      </View></View>
    <View style={s.field}><View style={s.counterRow}><Text style={s.label}>What do you teach?</Text>
      <Text accessibilityLiveRegion="polite" style={s.counter}>{v.expertise.length === 0 ? `Up to ${max}` : `${v.expertise.length} of ${max} selected`}</Text></View>
      <View accessibilityLabel="Subjects" style={s.grid}>
        {EXPERTISE_OPTIONS.map(o => { const on = v.expertise.includes(o.code); return <Pill key={o.code} text={o.label} role="checkbox" on={on} check onPress={() => onPickSubject(o.code)} disabled={!on && full} />; })}
        <Pill text="+ Other" name="Other subject" role="checkbox" on={other} check onPress={() => onPickSubject(OTHER_SUBJECT)} disabled={!other && full} />
      </View>
      {other && <TextInput accessibilityLabel="Your subject" placeholder="Type your subject" value={v.otherSubject} onChangeText={otherSubject => set({ otherSubject })} onBlur={() => touch('expertise')} maxLength={OTHER_SUBJECT_MAX_CHARS} autoCorrect={false} placeholderTextColor={c.dim} style={s.input} {...fieldA11y('err-expertise', errors.expertise)} />}
      <FieldError id="err-expertise" message={errors.expertise} /></View>
    <View style={s.field}><Text style={s.label}>Phone</Text>
      <View style={s.phoneRow}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Country code ${isd.dial} ${isd.label}`} accessibilityState={{ expanded: open }} onPress={() => setOpen(o => !o)} style={s.isd}><Text style={s.isdText}>{isd.label} {isd.dial} ▾</Text></Pressable>
        <TextInput accessibilityLabel="Phone number" value={v.phone} onChangeText={phone => set({ phone })} onBlur={() => touch('phone')} maxLength={20} autoCorrect={false} keyboardType="phone-pad" autoComplete="tel-national" placeholderTextColor={c.dim} style={[s.input, s.phoneInput]} {...fieldA11y('err-phone', errors.phone)} /></View>
      {open && <View style={s.menu} accessibilityRole="menu">{ISD_OPTIONS.map(o => <Pressable key={o.iso} accessibilityRole="menuitem" onPress={() => { set({ iso: o.iso }); setOpen(false); }} style={s.menuItem}><Text style={s.menuText}>{o.label} {o.dial}</Text></Pressable>)}</View>}
      <FieldError id="err-phone" message={errors.phone} /></View>
  </View>;
}

export function AcademyStep({ v, set, errors, touch, suggestions, askName, link }: { v: SetupValues; set: Set; errors: SetupErrors; touch: Touch; suggestions: string[]; askName: boolean; link: LinkAcademyProps }) {
  const box = useRef<React.ComponentRef<typeof TextInput>>(null);
  return <View style={s.stack}>
    <Text style={s.helper}>Shown to parents on invites and fees.</Text>
    {askName && <Field id="name2" label="Your name" value={v.owner} onChange={owner => set({ owner })} onBlur={() => touch('name')} max={100} autoComplete="name" error={errors.name} />}
    <View style={s.field}><Text style={s.label}>Academy name</Text>
      <View style={s.nameBox}>
        <TextInput ref={box} accessibilityLabel="Your academy name" value={v.academy} onChangeText={academy => set({ academy }, 'academy')} onBlur={() => touch('academy')} maxLength={ACADEMY_NAME_MAX} autoCorrect={false} placeholderTextColor={c.dim} style={s.nameInput} {...fieldA11y('err-academy', errors.academy)} />
        {!!v.academy && <Pressable accessibilityRole="button" accessibilityLabel="Clear academy name" hitSlop={8} onPress={() => { set({ academy: '' }, 'academy'); touch('academy'); box.current?.focus(); }} style={s.clear}><Text style={s.clearText}>✕</Text></Pressable>}
      </View>
      <FieldError id="err-academy" message={errors.academy} /></View>
    {suggestions.length > 0 && <View style={s.field}><Text style={s.label}>Suggestions</Text>
      <View style={s.row}>{suggestions.slice(0, 2).map(n => <Pressable key={n} accessibilityRole="button" accessibilityLabel={`Use ${n}`} onPress={() => set({ academy: n }, 'academy')} style={[s.bubble, v.academy === n && s.chipOn]}><Text style={[s.bubbleText, v.academy === n && s.chipTextOn]}>{n}</Text></Pressable>)}</View></View>}
    <LinkAcademy {...link} />
  </View>;
}

// Step 3 fallback (the pre-launchpad choice). The launchpad lane replaces it through SetupWizard's renderStep3.
export function ClassesStep({ v, set, errors }: { v: SetupValues; set: Set; errors: SetupErrors }) {
  const card = (kind: 'class' | 'students', title: string) => <Pressable key={kind} accessibilityRole="radio" accessibilityState={{ checked: v.finish === kind }} aria-checked={v.finish === kind} accessibilityLabel={title} onPress={() => set({ finish: kind })} style={[s.card, v.finish === kind && s.cardOn]}>
    <Text style={[s.cardTitle, v.finish === kind && s.chipTextOn]}>{title}</Text></Pressable>;
  return <View style={s.stack}>
    <View style={s.field} accessibilityRole="radiogroup">{card('class', 'Add a class')}{card('students', 'Add students')}<FieldError id="err-finish" message={errors.finish} /></View>
  </View>;
}
const s = StyleSheet.create({
  stack: { gap: 14 }, field: { gap: 6 }, row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  label: { color: c.muted, fontSize: 12.5, fontWeight: prototypeWeight(750) }, helper: { color: c.muted, fontSize: 13, lineHeight: 18 },
  counterRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }, counter: { color: c.muted, fontSize: 12.5 },
  input: { borderWidth: 1, borderColor: c.border, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 11, minHeight: 44, fontSize: 14, color: c.white, backgroundColor: c.raised },
  segments: { flexDirection: 'row', borderWidth: 1, borderColor: c.border, borderRadius: 12, backgroundColor: c.raised, overflow: 'hidden' },
  seg: { flex: 1, minHeight: 44, paddingHorizontal: 4, paddingVertical: 6, alignItems: 'center', justifyContent: 'center' }, segDivider: { borderLeftWidth: 1, borderLeftColor: c.border }, segOn: { backgroundColor: c.white },
  segText: { color: c.white, fontSize: 13, fontWeight: '700', textAlign: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 36, paddingHorizontal: 12, borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised, justifyContent: 'center' },
  chipOn: { backgroundColor: c.white, borderColor: c.white }, chipDim: { opacity: 0.4 }, tick: { fontSize: 12, fontWeight: '800' },
  chipText: { color: c.white, fontSize: 12.5, fontWeight: '700' }, chipTextOn: { color: c.black },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  phoneRow: { flexDirection: 'row', gap: 8 }, phoneInput: { flex: 1 }, isd: { minHeight: 44, paddingHorizontal: 10, borderRadius: 10, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised, justifyContent: 'center' }, isdText: { color: c.white, fontSize: 13, fontWeight: '700' },
  menu: { borderWidth: 1, borderColor: c.border, borderRadius: 10, backgroundColor: c.surface, maxHeight: 180, overflow: 'hidden' }, menuItem: { paddingVertical: 11, paddingHorizontal: 12 }, menuText: { color: c.white, fontSize: 13 },
  nameBox: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: c.border, borderRadius: 10, backgroundColor: c.raised, minHeight: 44 }, nameInput: { flex: 1, color: c.white, fontSize: 14, paddingVertical: 8, paddingHorizontal: 11, minHeight: 44 },
  clear: { width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }, clearText: { color: c.muted, fontSize: 14 },
  bubble: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised, maxWidth: '100%' }, bubbleText: { color: c.white, fontSize: 12.5, fontWeight: '600' },
  card: { paddingVertical: 10, paddingHorizontal: 14, borderRadius: 14, borderWidth: 1, borderColor: c.border, backgroundColor: c.raised, gap: 2, marginBottom: 8 }, cardOn: { backgroundColor: c.white, borderColor: c.white }, cardTitle: { color: c.white, fontSize: 15, fontWeight: '800' },
});
