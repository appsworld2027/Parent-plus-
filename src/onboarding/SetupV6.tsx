// V6-SCR-03 Your profile and V6-SCR-04 Name your academy. Looks only: SetupWizard owns every rule, draft and request; LinkAcademy owns linking.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, type TextInput } from 'react-native';
import { createLibrary } from '../library';
import { useLook } from '../ui/v6/look';
import { useFeedback } from '../ui/ActionFeedback';
import { HereOffline } from '../ui/v6/states';
import { Toast } from '../ui/v6/Toast';
import { Avatar } from '../ui/v6/Avatar';
import { INK } from '../ui/v6/ink';
import { PlainBody } from '../v6/shell/Fixed';
import { useTight } from '../ui/v6/dock';
import { Btn, Chip, FieldBox, NO_REACH, Stage, Steps, T, Tap, TitleBar, v6 } from '../ui/v6/kit';
import { firstNameFor, ACADEMY_NAME_MAX } from './academyNaming';
import { academyRequests, activeAcademyLinks, inviteCardTitle, requestAcademyLink, unlinkAcademy, type AcademyLink, type AcademyRequest } from './inviteLookup';
import { useLinkAcademy, type LinkAcademyProps } from './LinkAcademy';
import type { SetupErrors, SetupValues, Touch } from './SetupSteps';
import { V6_MAIN_SUBJECTS, searchSubjects, v6Home, v6SubjectLabel } from './v6Subjects';
import { DISPLAY_NAME_MAX } from './wizard';

type Props = {
  step: 'profile' | 'academy';
  /** The step the progress bar shows, when this screen is part of another journey (the invited coach's profile is step 3). */
  at?: number; v: SetupValues; set: (patch: Partial<SetupValues>, touched?: 'academy') => void; errors: SetupErrors; touch: Touch; busy: boolean;
  /** False when the coach already has three. */
  onPickSubject: (code: string) => boolean; suggestions: string[]; link: LinkAcademyProps; onBack: () => void; onNext: () => void;
  /** Set where the app already draws the notices, so none appears twice. */ noToast?: boolean;
};
const Problem = ({ text }: { text?: string }) => text ? <T accessibilityRole="alert" size={12.5} weight={600} color={v6.bad} style={{ marginTop: 4 }}>{text}</T> : null;

export function SetupV6(p: Props) {
  const { lib: { release } } = useLook(), home = v6Home(p.v.expertise), lib = useMemo(() => createLibrary({ subject: home, subjectName: home, release }), [home, release]);
  const { theme, palette } = lib.look, main = palette.main, profile = p.step === 'profile';
  return <Stage testID={`v6-${p.step}`} place={profile ? undefined : 'v6-name-academy'} glow={theme.colors.glow} base={theme.colors.base}>
    <TitleBar title={lib.text(profile ? 'common.your-profile' : 'b_academy.name-your-academy')} onBack={p.onBack} main={main} />
    <PlainBody key={p.step} testID="v6-body">
      <HereOffline />
      <Steps at={p.at ?? (profile ? 1 : 2)} names={[lib.text('common.profile'), lib.text('common.academy'), lib.text('common.classes')]} main={main} />
      {profile ? <ProfileBody {...p} lib={lib} home={home} /> : <AcademyBody {...p} lib={lib} />}
      <Btn kind="main" title={p.busy ? lib.text('auth.please-wait') : lib.text('common.continue')} disabled={p.busy} onPress={p.onNext} style={{ marginTop: profile ? 18 : 10, backgroundColor: main }} />
    </PlainBody>
    {!p.noToast && <Toast />}
  </Stage>;
}
type Lib = ReturnType<typeof createLibrary>;
function ProfileBody({ v, set, errors, touch, onPickSubject, lib, home }: Props & { lib: Lib; home: string }) {
  const [open, setOpen] = useState(false), [query, setQuery] = useState(''), { show } = useFeedback();
  const accent = lib.look.palette.accent, main = lib.look.palette.main, first = firstNameFor(v.owner);
  const pick = (code: string, close = false) => { const ok = onPickSubject(code); touch('expertise'); if (!ok) show({ kind: 'info', title: '', message: lib.text('b_profile.up-to-3'), source: 'v6-subjects' }); if (ok && close) { setOpen(false); setQuery(''); } };
  const extra = v.expertise.filter(c => !(V6_MAIN_SUBJECTS as readonly string[]).includes(c)), found = searchSubjects(query);
  return <>
    <FieldBox label={lib.text('common.name')} value={v.owner} onChangeText={owner => set({ owner })} onBlur={() => touch('name')} error={errors.name} maxLength={100} autoComplete="name" autoCorrect={false} />
    <View style={{ height: 12 }} />
    <FieldBox label={lib.text('common.what-kids-and-parents-call-you')} note={lib.text('common.optional')} labelLine={18.2} placeholder={first ? lib.text('common.e-g-coach-name-name-ma-am', { name: first }) : ''} value={v.callName} onChangeText={callName => set({ callName })} maxLength={DISPLAY_NAME_MAX} autoCorrect={false} />
    <T size={13} color={v6.muted} style={{ marginTop: 12 }}>{lib.text('common.what-do-you-teach')} {lib.text('common.up-to-3')}</T>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {V6_MAIN_SUBJECTS.map(c => <Chip key={c} role="checkbox" title={lib.text(`b_profile.${c}`)} on={v.expertise.includes(c)} accent={accent} onPress={() => pick(c)} />)}
      {extra.map(c => <Chip key={c} role="checkbox" title={`${v6SubjectLabel(c) ?? c} ✓`} on accent={accent} onPress={() => pick(c)} />)}
      <Chip title={lib.text('common.other')} onPress={() => setOpen(o => !o)} />
    </View>
    <Problem text={errors.expertise} />
    {open && <Panel>
      <FieldBox showLabel={false} label={lib.text('b_profile.search-subjects')} placeholder={lib.text('b_profile.search')} value={query} onChangeText={setQuery} autoCorrect={false} maxLength={40} />
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>{found.map(x => <Chip key={x.code} role="checkbox" title={x.label} on={v.expertise.includes(x.code)} accent={accent} onPress={() => pick(x.code, true)} />)}</View>
      {!found.length && <T size={13} color={v6.muted} style={{ paddingVertical: 6 }}>{lib.text('b_profile.not-listed')}</T>}
    </Panel>}
    <Caps>{lib.text('common.select-gender-to-personalise-your-profile')}</Caps>
    <View accessibilityRole="radiogroup" accessibilityLabel={lib.text('b_profile.gender')} style={{ flexDirection: 'row', gap: 10, marginTop: 8 }}>
      {([['F', 'common.female', 'f1'], ['M', 'common.male', 'm1']] as const).map(([g, label, avatar]) => { const on = v.gender === g;
        return <Tap key={g} reach={NO_REACH} accessibilityRole="radio" accessibilityLabel={lib.text(label)} aria-checked={on} onPress={() => set({ gender: on ? '' : g })} style={{ flex: 1, alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 18, borderWidth: 1, borderColor: on ? main : v6.line, backgroundColor: v6.card, boxShadow: on ? `0 0 0 2px ${main}33` : undefined }}>
          <Avatar id={avatar} size={56} subject={home} accent={accent} /><T size={11.5} color={on ? v6.ink : v6.muted}>{lib.text(label)}</T></Tap>; })}
    </View>
  </>;
}
/** V6's card before there is a coach: V6.5 draws it closer on a screen that would scroll. */
function Panel({ children }: React.PropsWithChildren) { const tight = useTight(); return <View style={{ marginTop: 8, paddingVertical: tight ? 10 : 15, paddingHorizontal: tight ? 13 : 15, borderRadius: 22, borderWidth: 1, borderColor: v6.line, backgroundColor: INK.card }}>{children}</View>; }
/** Small capitals over a group of choices. */
function Caps({ children }: React.PropsWithChildren) { const tight = useTight(); return <T size={10.5} weight={700} track={0.13} color={v6.muted} style={{ marginTop: tight ? 9 : 16, marginBottom: tight ? -2 : 0, textTransform: 'uppercase' }}>{children}</T>; }
const AcademyRow = ({ name, area, children }: { name: string; area?: string; children?: React.ReactNode }) =>
  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: v6.line }}>
    <View style={{ flex: 1 }}><T weight={700}>{name}</T>{!!area && <T size={13} color={v6.muted}>{area}</T>}</View>{children}</View>;
function AcademyBody({ v, set, errors, touch, suggestions, link, lib }: Props & { lib: Lib }) {
  const box = useRef<React.ComponentRef<typeof TextInput>>(null), main = lib.look.palette.main;
  const a = useLinkAcademy(link), joining = a.shown.k === 'joining';
  // The academies already linked, so they are still there (and can be unlinked) after leaving and coming back.
  const [links, setLinks] = useState<AcademyLink[]>([]), [areas, setAreas] = useState<Record<string, string>>({}), { show, dismiss } = useFeedback();
  const [requests, setRequests] = useState<AcademyRequest[] | null>(null);
  const refresh = async () => { const [l, r] = await Promise.all([activeAcademyLinks(link.client), academyRequests(link.client)]); setLinks(l); setRequests(r); };
  useEffect(() => { void refresh(); }, [link.linkedName]); // eslint-disable-line react-hooks/exhaustive-deps
  async function join() {
    const card = a.card!;
    if (card.area) setAreas(x => ({ ...x, [card.academyName]: card.area! }));
    if (await a.join(card)) dismiss('v6-link'); // "Not sent" was about an earlier try; they are linked now (QA-DEF-14003)
  }
  async function unlink(l: AcademyLink) {
    dismiss('v6-unlink'); // said about an earlier try (QA-DEF-13755)
    if (!(await unlinkAcademy(link.client, l.id))) { show({ kind: 'error', title: lib.text('b_academy.not-unlinked'), message: lib.text('b_academy.try-again'), source: 'v6-unlink' }); return; }
    a.edit(''); link.onUnlinked?.(); await refresh();
  }
  async function ask(r: AcademyRequest) {
    const out = await requestAcademyLink(link.client, r.name, r.area);
    if (out === 'later' || out === 'needs-link' || out === 'failed') { show({ kind: 'error', title: lib.text('b_academy.not-sent'), message: lib.text(out === 'later' ? 'b_academy.request-later' : out === 'needs-link' ? 'b_academy.ask-for-invite' : 'b_academy.try-again'), source: 'v6-link' }); return; }
    dismiss('v6-link'); await refresh(); // "Not sent" was about an earlier try (QA-DEF-13571)
  }
  // Search results keep V6's order; what is already linked or waiting stays listed even without a search.
  const found = a.shown.k === 'rows' ? a.shown.rows : [], same = (x: AcademyRequest, y: AcademyRequest) => x.name === y.name && x.area === y.area;
  const linkOf = (name: string) => links.find(l => l.name === name), waiting = (requests ?? []).filter(q => !linkOf(q.name)); // linked by an invite since: nobody needs to approve it any more (QA-DEF-14003)
  const kept = links.filter(l => !found.some(r => r.name === l.name)), asked = waiting.filter(q => !found.some(r => same(r, q)));
  const pill = { paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: 'transparent', marginTop: 3, marginRight: 4 } as const;
  const linkedRow = (l: AcademyLink, area?: string) => <AcademyRow key={l.id} name={l.name} area={area}><View style={[pill, { backgroundColor: lib.look.palette.accent }]}><T size={12.5} weight={600} color={v6.onAccent}>{lib.text('b_academy.linked')}</T></View>
    <Btn small title={lib.text('b_academy.unlink')} onPress={() => { void unlink(l); }} style={{ backgroundColor: 'transparent' }} /></AcademyRow>;
  const waitingRow = (r: AcademyRequest) => <AcademyRow key={`${r.name}|${r.area}`} name={r.name} area={r.area}><View style={[pill, { backgroundColor: v6.chipFill }]}><T size={12.5} weight={600}>{lib.text('b_academy.requested')}</T></View></AcademyRow>;
  const note = a.shown.k === 'note' ? a.shown.message : a.shown.k === 'checking' ? lib.text('b_academy.checking') : a.hint;
  return <>
    <T size={13} color={v6.muted} style={{ marginBottom: 8 }}>{lib.text('b_academy.shown-to-parents-on-invites-and-fees')}</T>
    {!v.owner.trim() && <View style={{ marginBottom: 12 }}><FieldBox label={lib.text('common.name')} value={v.owner} onChangeText={owner => set({ owner })} onBlur={() => touch('name')} error={errors.name} maxLength={100} autoComplete="name" autoCorrect={false} /></View>}
    <FieldBox ref={box} showLabel={false} label={lib.text('b_academy.academy-name')} value={v.academy} onChangeText={academy => set({ academy }, 'academy')} onBlur={() => touch('academy')} error={errors.academy} maxLength={ACADEMY_NAME_MAX} autoCorrect={false}
      side={!!v.academy && <Tap reach={{ top: 12, right: 12, bottom: 14, left: 22 }} accessibilityLabel={lib.text('b_academy.clear')} onPress={() => { set({ academy: '' }, 'academy'); touch('academy'); box.current?.focus(); }} style={{ position: 'absolute', right: 12, top: 10 }}><T size={14} color={v6.muted}>✕</T></Tap>} />
    {suggestions.length > 0 && <View style={{ marginTop: 6 }}><T size={11} line={19.6 / 11} color={v6.muted}>{lib.text('b_academy.suggestions')}</T>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>{suggestions.slice(0, 2).map(n => <Chip key={n} title={n} onPress={() => set({ academy: n }, 'academy')} />)}</View></View>}
    <View style={{ height: 1, backgroundColor: v6.line, marginTop: 20, marginBottom: 12 }} />
    <T accessibilityRole="header" size={15} weight={700} track={-0.01} line={1.24}>{lib.text('b_academy.teach-at-another-academy-too')} <T size={13} weight={500} color={v6.muted} track={-0.01 * 17 / 13}>{lib.text('b_academy.optional')}</T></T>
    <View style={{ marginTop: 8 }}><FieldBox showLabel={false} label={lib.text('b_academy.academy-name-code-or-link')} placeholder={lib.text('b_academy.name-code-or-link')} value={a.text} onChangeText={a.edit} autoCapitalize="none" autoCorrect={false}
      side={!a.text && <Tap reach={{ top: 12, right: 8, bottom: 15, left: 8 }} accessibilityLabel={lib.text('b_academy.paste')} onPress={() => { void a.paste(); }} style={{ position: 'absolute', right: 10, top: 9 }}><T size={13} weight={700} color={main}>{lib.text('b_academy.paste')}</T></Tap>} /></View>
    {a.card && <View style={{ marginTop: 10, marginBottom: 5, padding: 15, borderRadius: 22, borderWidth: 1, borderColor: main, backgroundColor: INK.card, boxShadow: `inset 0 0 0 1px ${main}, 0 10px 30px ${INK.nextGlow}` }}>
      <T size={10.5} weight={700} track={0.13} color={v6.muted} style={{ textTransform: 'uppercase' }}>{lib.text('b_academy.invite')}</T>
      <T accessibilityRole="header" size={17} weight={700} track={-0.01} line={1.2} style={{ marginTop: 3 }}>{inviteCardTitle(a.card, lib.text)}</T>
      <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}><Btn small kind="main" title={lib.text(joining ? 'b_academy.joining' : 'b_academy.join')} disabled={joining} onPress={() => { void join(); }} style={{ backgroundColor: main }} /><Btn small title={lib.text('b_academy.not-this-one')} onPress={a.notThis} style={{ backgroundColor: 'transparent' }} /></View></View>}
    {!!note && <T accessibilityLiveRegion="polite" testID="link-note" size={12.5} color={v6.warn} style={{ marginTop: 6 }}>{note}</T>}
    {(kept.length > 0 || asked.length > 0 || found.length > 0) && <View accessibilityRole="list">
      {kept.map(l => linkedRow(l, areas[l.name]))}
      {asked.map(waitingRow)}
      {found.map(r => { const l = linkOf(r.name); if (l) return linkedRow(l, r.area); if (waiting.some(q => same(q, r))) return waitingRow(r);
        return <AcademyRow key={`${r.name}|${r.area}`} name={r.name} area={r.area}>{!!requests && <Btn small title={lib.text('b_academy.link')} onPress={() => { void ask(r); }} />}</AcademyRow>; })}
      {!requests && found.length > 0 && <T size={12.5} color={v6.muted} style={{ marginTop: 6 }}>{lib.text('b_academy.ask-for-invite')}</T>}</View>}
    {waiting.length > 0 && <T accessibilityLiveRegion="polite" size={12.5} color={v6.muted} style={{ marginTop: 6 }}>{lib.text('b_academy.owner-approves')}</T>}
    {a.shown.k === 'rows' && !found.length && !links.length && !waiting.length && <T accessibilityLiveRegion="polite" size={13} color={v6.muted} style={{ paddingVertical: 10 }}>{lib.text('b_academy.none-found')}</T>}
    <T size={11.5} color={v6.muted} style={{ marginTop: 6 }}>{lib.text('b_academy.search-shows-academies-that-chose-to-be-foun')}</T>
  </>;
}
