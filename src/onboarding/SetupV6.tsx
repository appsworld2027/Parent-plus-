// V6-SCR-03 Your profile and V6-SCR-04 Name your academy. Looks only: SetupWizard owns every rule, draft and request; LinkAcademy owns linking.
import React, { useMemo, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View, type TextInput } from 'react-native';
import { createLibrary } from '../library';
import { ActionFeedback } from '../ui/ActionFeedback';
import { Avatar } from '../ui/v6/Avatar';
import { Btn, Chip, FieldBox, Stage, Steps, T, TitleBar, v6 } from '../ui/v6/kit';
import { firstNameFor, ACADEMY_NAME_MAX } from './academyNaming';
import { inviteCardTitle } from './inviteLookup';
import { useLinkAcademy, type LinkAcademyProps } from './LinkAcademy';
import type { SetupErrors, SetupValues, Touch } from './SetupSteps';
import { V6_MAIN_SUBJECTS, searchSubjects, v6Home, v6SubjectLabel } from './v6Subjects';
import { DISPLAY_NAME_MAX } from './wizard';

type Props = {
  step: 'profile' | 'academy'; v: SetupValues; set: (patch: Partial<SetupValues>, touched?: 'academy') => void; errors: SetupErrors; touch: Touch; busy: boolean;
  /** False when the coach already has three. */
  onPickSubject: (code: string) => boolean; suggestions: string[]; link: LinkAcademyProps; onBack: () => void; onNext: () => void;
};
const Problem = ({ text }: { text?: string }) => text ? <T accessibilityRole="alert" size={12.5} weight={600} color={v6.bad} style={{ marginTop: 4 }}>{text}</T> : null;

export function SetupV6(p: Props) {
  const home = v6Home(p.v.expertise), lib = useMemo(() => createLibrary({ subject: home, subjectName: home }), [home]);
  const { theme, palette } = lib.look, main = palette.main, profile = p.step === 'profile';
  return <Stage testID={`v6-${p.step}`} glow={theme.colors.glow} base={theme.colors.base}><ActionFeedback />
    <TitleBar title={lib.text(profile ? 'common.your-profile' : 'b_academy.name-your-academy')} onBack={p.onBack} main={main} />
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView key={p.step} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 6, paddingHorizontal: 16, paddingBottom: 22 }}>
      <Steps at={profile ? 1 : 2} names={[lib.text('common.profile'), lib.text('common.academy'), lib.text('common.classes')]} main={main} />
      {profile ? <ProfileBody {...p} lib={lib} home={home} /> : <AcademyBody {...p} lib={lib} />}
      <Btn kind="main" title={p.busy ? 'Please wait…' : lib.text('common.continue')} disabled={p.busy} onPress={p.onNext} style={{ marginTop: profile ? 18 : 10, backgroundColor: main }} />
    </ScrollView></KeyboardAvoidingView>
  </Stage>;
}
type Lib = ReturnType<typeof createLibrary>;
function ProfileBody({ v, set, errors, touch, onPickSubject, lib, home }: Props & { lib: Lib; home: string }) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState(''), [full, setFull] = useState(false);
  const accent = lib.look.palette.accent, main = lib.look.palette.main, first = firstNameFor(v.owner) || 'Ananya';
  const pick = (code: string, close = false) => { const ok = onPickSubject(code); setFull(!ok); touch('expertise'); if (ok && close) { setOpen(false); setQuery(''); } };
  const extra = v.expertise.filter(c => !(V6_MAIN_SUBJECTS as readonly string[]).includes(c)), found = searchSubjects(query);
  return <>
    <FieldBox label={lib.text('common.name')} value={v.owner} onChangeText={owner => set({ owner })} onBlur={() => touch('name')} error={errors.name} maxLength={100} autoComplete="name" autoCorrect={false} />
    <View style={{ height: 12 }} />
    <FieldBox label={lib.text('common.what-kids-and-parents-call-you')} note={lib.text('common.optional')} labelLine={18.2} placeholder={lib.text('common.e-g-coach-name-name-ma-am', { name: first })} value={v.callName} onChangeText={callName => set({ callName })} maxLength={DISPLAY_NAME_MAX} autoCorrect={false} />
    <T size={13} color={v6.muted} style={{ marginTop: 12 }}>{lib.text('common.what-do-you-teach')} {lib.text('common.up-to-3')}</T>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {V6_MAIN_SUBJECTS.map(c => <Chip key={c} role="checkbox" title={lib.text(`b_profile.${c}`)} on={v.expertise.includes(c)} accent={accent} onPress={() => pick(c)} />)}
      {extra.map(c => <Chip key={c} role="checkbox" title={`${v6SubjectLabel(c) ?? c} ✓`} on accent={accent} onPress={() => pick(c)} />)}
      <Chip title={lib.text('common.other')} onPress={() => setOpen(o => !o)} />
    </View>
    {full && <T accessibilityLiveRegion="polite" size={12.5} weight={600} color={v6.warn} style={{ marginTop: 6 }}>{lib.text('b_profile.up-to-3')}</T>}
    <Problem text={errors.expertise} />
    {open && <View style={{ marginTop: 8, padding: 15, borderRadius: 22, borderWidth: 1, borderColor: v6.line, backgroundColor: v6.card }}>
      <FieldBox showLabel={false} label="Search subjects" placeholder={lib.text('b_profile.search')} value={query} onChangeText={setQuery} autoCorrect={false} maxLength={40} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>{found.map(x => <Chip key={x.code} role="checkbox" title={x.label} on={v.expertise.includes(x.code)} accent={accent} onPress={() => pick(x.code, true)} />)}</View>
      {!found.length && <T size={13} color={v6.muted} style={{ paddingVertical: 6 }}>{lib.text('b_profile.not-listed')}</T>}
    </View>}
    <T size={10.5} weight={700} track={0.13} color={v6.muted} style={{ marginTop: 16, textTransform: 'uppercase' }}>{lib.text('common.select-gender-to-personalise-your-profile')}</T>
    <View accessibilityRole="radiogroup" accessibilityLabel="Gender" style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
      {([['F', 'common.female', 'f1'], ['M', 'common.male', 'm1']] as const).map(([g, label, avatar]) => { const on = v.gender === g;
        return <Pressable key={g} accessibilityRole="radio" accessibilityLabel={lib.text(label)} aria-checked={on} onPress={() => set({ gender: on ? '' : g })} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 18, borderWidth: 1, borderColor: on ? main : v6.line, backgroundColor: v6.card, boxShadow: on ? `0 0 0 2px ${main}33` : undefined }}>
          <Avatar id={avatar} size={56} subject={home} accent={accent} /><T size={11.5} color={on ? v6.ink : v6.muted}>{lib.text(label)}</T></Pressable>; })}
    </View>
  </>;
}
function AcademyBody({ v, set, errors, touch, suggestions, link, lib }: Props & { lib: Lib }) {
  const box = useRef<React.ComponentRef<typeof TextInput>>(null), main = lib.look.palette.main;
  const a = useLinkAcademy(link), joining = a.shown.k === 'joining';
  const note = a.shown.k === 'note' ? a.shown.message : a.shown.k === 'checking' ? 'Checking…' : a.hint;
  return <>
    <T size={13} color={v6.muted} style={{ marginBottom: 8 }}>{lib.text('b_academy.shown-to-parents-on-invites-and-fees')}</T>
    {!v.owner.trim() && <View style={{ marginBottom: 12 }}><FieldBox label={lib.text('common.name')} value={v.owner} onChangeText={owner => set({ owner })} onBlur={() => touch('name')} error={errors.name} maxLength={100} autoComplete="name" autoCorrect={false} /></View>}
    <FieldBox ref={box} showLabel={false} label={lib.text('b_academy.academy-name')} value={v.academy} onChangeText={academy => set({ academy }, 'academy')} onBlur={() => touch('academy')} error={errors.academy} maxLength={ACADEMY_NAME_MAX} autoCorrect={false}
      side={!!v.academy && <Pressable accessibilityRole="button" accessibilityLabel={lib.text('b_academy.clear')} hitSlop={12} onPress={() => { set({ academy: '' }, 'academy'); touch('academy'); box.current?.focus(); }} style={{ position: 'absolute', right: 12, top: 10 }}><T size={14} color={v6.muted}>✕</T></Pressable>} />
    {suggestions.length > 0 && <View style={{ marginTop: 6 }}><T size={11} line={19.6 / 11} color={v6.muted}>{lib.text('b_academy.suggestions')}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{suggestions.slice(0, 2).map(n => <Chip key={n} title={n} onPress={() => set({ academy: n }, 'academy')} />)}</View></View>}
    <View style={{ height: 1, backgroundColor: v6.line, marginTop: 20, marginBottom: 12 }} />
    <T accessibilityRole="header" size={15} weight={700} track={-0.01} line={1.24}>{lib.text('b_academy.teach-at-another-academy-too')} <T size={13} weight={500} color={v6.muted} track={-0.01 * 17 / 13}>{lib.text('b_academy.optional')}</T></T>
    {link.linkedName ? <T accessibilityLiveRegion="polite" size={13.5} weight={700} color={v6.good} style={{ marginTop: 8 }}>✓ Linked to {link.linkedName}</T> : <>
      <View style={{ marginTop: 8 }}><FieldBox showLabel={false} label={lib.text('b_academy.academy-name-code-or-link')} placeholder={lib.text('b_academy.name-code-or-link')} value={a.text} onChangeText={a.edit} autoCapitalize="none" autoCorrect={false}
        side={!a.text && <Pressable accessibilityRole="button" accessibilityLabel={lib.text('b_academy.paste')} hitSlop={12} onPress={() => { void a.paste(); }} style={{ position: 'absolute', right: 10, top: 9 }}><T size={13} weight={700} color={main}>{lib.text('b_academy.paste')}</T></Pressable>} /></View>
      {a.card && <View style={{ marginTop: 10, padding: 15, borderRadius: 22, borderWidth: 1, borderColor: main, backgroundColor: v6.card }}>
        <T accessibilityRole="header" size={17} weight={700} track={-0.01} line={1.2}>{inviteCardTitle(a.card)}</T>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><Btn small kind="main" title={joining ? 'Joining…' : 'Join academy'} disabled={joining} onPress={() => { void a.join(a.card!); }} style={{ backgroundColor: main }} /><Btn small title="Not this one?" onPress={a.notThis} /></View></View>}
      {!!note && <T accessibilityLiveRegion="polite" testID="link-note" size={12.5} color={v6.warn} style={{ marginTop: 6 }}>{note}</T>}
      {a.shown.k === 'rows' && <View accessibilityRole="list" style={{ marginTop: 4 }}>{a.shown.rows.map(r => <View key={`${r.name}|${r.area}`} style={{ paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: v6.line }}><T weight={700}>{r.name}</T><T size={13} color={v6.muted}>{r.area}</T></View>)}
        <T size={12.5} color={v6.muted} style={{ marginTop: 6 }}>To join one, ask the academy for its invite link or code.</T></View>}
      <T size={11.5} color={v6.muted} style={{ marginTop: 6 }}>{lib.text('b_academy.search-shows-academies-that-chose-to-be-foun')}</T>
    </>}
  </>;
}
