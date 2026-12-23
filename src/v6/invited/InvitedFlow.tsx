// The invited coach (V6-SCR-10 to 14): invitation, (number), role, profile, classes. The database decides what each link may do
// and remembers the step, so a closed browser resumes here. Nothing about the academy is shown before the link is valid.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { createLibrary } from '../../library';
import { SetupV6 } from '../../onboarding/SetupV6';
import type { SetupErrors, SetupValues, Touch } from '../../onboarding/SetupSteps';
import { toggleExpertise } from '../../onboarding/role';
import { validateProfileStep } from '../../onboarding/wizard';
import { v6Home } from '../../onboarding/v6Subjects';
import { ActionFeedback, useFeedback } from '../../ui/ActionFeedback';
import { Btn, FieldBox, Stage, T, v6 } from '../../ui/v6/kit';
import { badInviteText, classLine, classSummary, goBack, goNext, screenFor, type AssignedClass, type BadInvite, type SavedStep, type Screen } from './flow';
import { Card, ClassRow, QuietChip, Seg, TitleSub } from './parts';
import { invitedService, type InviteState } from './service';
import { supabaseProfileStore, type ProfileStore } from './profileStore';
import type { RpcLike } from './service';
import { WORDS } from './words';

type Props = { token: string; client: RpcLike | null; store?: ProfileStore; onDone: () => void; onClose: () => void };
type Joined = Extract<InviteState, { academy: string }>;
type View_ = { k: 'loading' } | { k: 'bad'; why: BadInvite } | { k: 'at'; screen: Screen; invite: Joined };
const BLANK: SetupValues = { role: 'teacher', owner: '', callName: '', gender: '', expertise: [], otherSubject: '', iso: 'IN', phone: '', academy: '', finish: '' };

export function InvitedFlow({ token, client, store = supabaseProfileStore, onDone, onClose }: Props) {
  const [view, setView] = useState<View_>({ k: 'loading' }), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  const [v, setV] = useState<SetupValues>(BLANK), [touched, setTouched] = useState<ReadonlySet<string>>(new Set()), [saveError, setSaveError] = useState<SetupErrors>({});
  const [classes, setClasses] = useState<AssignedClass[] | null | undefined>(undefined);
  const lock = useRef(false), feedback = useFeedback();

  const load = useCallback(async () => {
    setView({ k: 'loading' });
    const s = await invitedService.state(client, token);
    if (!('academy' in s)) { setView({ k: 'bad', why: s.status }); return; }
    const screen: Screen = s.status === 'joined' && s.step ? screenFor(s.step) : 'invite';
    if (screen === 'done') { onDone(); return; }
    setView({ k: 'at', screen, invite: s });
    // What the coach already told us, then the name the owner typed for them. Never overwrites typing.
    const known = await store.load().catch(() => null);
    setV(prev => prev.owner || prev.expertise.length ? prev : { ...prev, ...known, owner: known?.owner || s.suggestedName });
  }, [client, token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, [load]);

  const subject = view.k === 'at' ? (v.expertise.length ? v6Home(v.expertise) : v6Home([view.invite.subject])) : 'drawing';
  const lib = useMemo(() => createLibrary({ subject, subjectName: subject }), [subject]);
  const { theme, palette } = lib.look, main = palette.main;

  /** One action at a time; a double tap does nothing. */
  async function once(work: () => Promise<void>) {
    if (lock.current) return; lock.current = true; setBusy(true); setProblem('');
    try { await work(); } finally { lock.current = false; setBusy(false); }
  }
  const show = (screen: Screen) => { setProblem(''); setView(x => x.k === 'at' ? { ...x, screen } : x); };
  /** Saves where the coach is, then moves. A failed save keeps them here. */
  const move = (to: SavedStep) => once(async () => {
    if (!await invitedService.saveStep(client, token, to)) { setProblem(WORDS.notSaved); return; }
    if (to === 'done') onDone(); else show(screenFor(to));
  });
  const accept = () => once(async () => {
    const at = await invitedService.accept(client, token);
    if (at === 'done') { onDone(); return; }
    if (at) { show(at === 'verify' ? goNext('invite') : screenFor(at)); return; }
    const s = await invitedService.state(client, token);
    if ('academy' in s) setProblem(WORDS.notJoined); else setView({ k: 'bad', why: s.status });
  });
  const loadClasses = useCallback(async () => { setClasses(undefined); setClasses(await invitedService.classes(client, token)); }, [client, token]);
  const screen = view.k === 'at' ? view.screen : null;
  useEffect(() => { if (screen === 'classes') void loadClasses(); }, [screen, loadClasses]);

  const frame = (testID: string, title: string, sub: string, onBack: () => void, body: React.ReactNode) =>
    <Stage testID={testID} glow={theme.colors.glow} base={theme.colors.base}><ActionFeedback />
      <TitleSub title={title} sub={sub} onBack={onBack} main={main} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 6, paddingHorizontal: 16, paddingBottom: 22 }}>{body}</ScrollView>
    </Stage>;
  const note = !!problem && <T accessibilityRole="alert" size={13} weight={600} color={v6.bad} style={{ marginTop: 10 }}>{problem}</T>;
  const primary = (title: string, onPress: () => void, top = 0) => <Btn kind="main" title={title} disabled={busy} onPress={onPress} style={{ marginTop: top, backgroundColor: main }} />;

  if (view.k === 'loading') return <Stage testID="v6-invite-loading" glow={theme.colors.glow} base={theme.colors.base}><View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}><ActivityIndicator accessibilityLabel={WORDS.checking} color={main} /><T size={13} color={v6.muted}>{WORDS.checking}</T></View></Stage>;
  if (view.k === 'bad') return frame('v6-invite-bad', lib.text('a_invite.your-invitation'), lib.text('a_invite.from-your-academy'), onClose, <>
    <Card><T accessibilityRole="alert" size={14}>{badInviteText(view.why)}</T></Card>
    {view.why === 'offline' ? <>{primary(WORDS.tryAgain, () => { void load(); })}<Btn title={WORDS.close} onPress={onClose} style={{ marginTop: 10 }} /></> : primary(WORDS.close, onClose)}
  </>);

  const { invite } = view, back = () => show(goBack(view.screen));
  if (view.screen === 'invite') return frame('v6-invite', lib.text('a_invite.your-invitation'), lib.text('a_invite.from-your-academy'), () => { if (invite.status === 'joined') show(goNext('invite')); else onClose(); }, <>
    <Card outline={main}>
      <T size={10.5} weight={700} track={0.13} color={v6.muted} style={{ textTransform: 'uppercase' }}>{lib.text('a_invite.invited-by')}</T>
      <T accessibilityRole="header" size={22} weight={700} track={-0.01} line={1.2} style={{ marginVertical: 4 }}>{invite.academy}</T>
      <T size={13} color={v6.muted}>{lib.text('a_invite.owner-owner-role-coach', { owner: invite.owner })}</T>
      <T size={13} color={v6.muted} style={{ marginTop: 8, marginRight: 2 }}>{lib.text('a_invite.you-will-join-their-workspace-you-will-not-g')}</T>
    </Card>
    {primary(lib.text('a_invite.accept-and-verify-my-number'), () => { void accept(); })}
    {note}
    <T size={13} color={v6.muted} style={{ marginTop: 10 }}>{lib.text('a_invite.not-expecting-this-close-the-page-nothing-is')}</T>
  </>);
  // OD-5: out of the live path while VERIFY_BY_CODE is off (flow.ts). It sends and checks nothing and claims nothing.
  if (view.screen === 'verify') return frame('v6-verify', lib.text('a_verify.verify-your-number'), lib.text('common.step-1-of-3'), back,
    <VerifyBody lib={lib} main={main}>{primary(lib.text('a_verify.verify'), () => { void move('role'); })}{note}</VerifyBody>);
  if (view.screen === 'role') return frame('v6-role', lib.text('a_role.your-role'), lib.text('common.step-2-of-3'), back, <>
    <Seg at={2} main={main} below={0} />
    <Card><T accessibilityRole="header" size={17} weight={700} track={-0.01} line={1.2}>{lib.text('a_role.coach-at-academy', { academy: invite.academy })}</T>
      <T size={13} color={v6.muted} style={{ marginTop: 6 }}>{lib.text('a_role.you-teach-the-batches-assigned-to-you-the-ow')}</T></Card>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4, height: 36.5 }}>
      <T size={13} color={v6.muted}>{lib.text('a_role.not-right')}</T>
      <QuietChip title={lib.text('a_role.ask-the-owner-to-change-it')} disabled={busy} onPress={() => { void once(async () => {
        const ok = await invitedService.askRoleChange(client, token);
        feedback.show({ kind: ok ? 'success' : 'error', title: '', message: ok ? WORDS.requestSent : WORDS.requestFailed, source: 'v6-invited', ...(ok ? { autoDismissMs: 2500 } : {}) });
      }); }} />
    </View>
    {primary(lib.text('a_role.looks-right'), () => { void move('profile'); }, 10)}
    {note}
  </>);
  if (view.screen === 'profile') {
    const valid = validateProfileStep(v), errors: SetupErrors = { ...saveError };
    if (!valid.ok) for (const k of ['name', 'expertise'] as const) if (touched.has(k) && valid.errors[k]) errors[k] = valid.errors[k];
    const touch: Touch = f => setTouched(t => t.has(f) ? t : new Set(t).add(f));
    return <SetupV6 step="profile" v={v} errors={errors} touch={touch} busy={busy} suggestions={[]}
      set={patch => { setSaveError({}); setV(prev => ({ ...prev, ...patch })); }}
      onPickSubject={code => { const r = toggleExpertise(v.expertise, code, v.role); if (r.refused) return false; setV(prev => ({ ...prev, expertise: r.next })); return true; }}
      link={{ client: null as never, initialToken: null, linkedName: null, onLinked: () => undefined }} onBack={back}
      onNext={() => { setTouched(new Set(['name', 'expertise'])); if (!valid.ok) return; void once(async () => {
        if (!await store.save(valid.value) || !await invitedService.saveStep(client, token, 'classes')) { setSaveError({ name: WORDS.notSaved }); return; }
        show('classes');
      }); }} />;
  }
  return frame('v6-assigned', lib.text('a_assigned.your-classes'), lib.text('a_assigned.set-up-by-your-academy'), back, <>
    {classes === undefined ? <ActivityIndicator accessibilityLabel={lib.text('a_assigned.your-classes')} color={main} style={{ marginVertical: 24 }} />
      : classes === null ? <Card><T accessibilityRole="alert">{WORDS.classesFailed}</T><Btn small title={WORDS.tryAgain} onPress={() => { void loadClasses(); }} style={{ marginTop: 10 }} /></Card>
      : !classes.length ? <Card><T>{WORDS.noClasses}</T></Card>
      : <><Card outline={main}>
          <T size={10.5} weight={700} track={0.13} color={v6.muted} style={{ textTransform: 'uppercase' }}>{lib.text('a_assigned.ready-when-you-are')}</T>
          <T accessibilityRole="header" size={17} weight={700} track={-0.01} line={1.2}>{classSummary(classes)}</T>
          <T size={13} color={v6.muted}>{lib.text('a_assigned.already-created-no-typing-needed')}</T></Card>
        {classes.map((c, i) => <ClassRow key={`${c.name}|${i}`} name={c.name} line={classLine(c)} last={i === classes.length - 1} />)}</>}
    {primary(lib.text('a_assigned.set-up-my-space'), () => { void move('done'); }, 10)}
    {note}
  </>);
}
function VerifyBody({ lib, main, children }: React.PropsWithChildren<{ lib: ReturnType<typeof createLibrary>; main: string }>) {
  const [mobile, setMobile] = useState(''), [code, setCode] = useState('');
  return <><Seg at={1} main={main} />
    <FieldBox label={lib.text('a_verify.mobile-number')} labelLine={18.2} value={mobile} onChangeText={setMobile} keyboardType="phone-pad" autoComplete="tel" maxLength={20} />
    <View style={{ height: 10 }} />
    <FieldBox label={lib.text('a_verify.code')} labelLine={18.2} value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={8} />
    <View style={{ height: 10 }} />{children}</>;
}
