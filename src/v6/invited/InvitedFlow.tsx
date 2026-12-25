// The invited coach (V6-SCR-10 to 14): invitation, (number), role, profile, classes. The database decides what each link may do
// and remembers the step, so a closed browser resumes here. Nothing about the academy is shown before the link is valid.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SetupV6 } from '../../onboarding/SetupV6';
import type { SetupErrors, SetupValues, Touch } from '../../onboarding/SetupSteps';
import { toggleExpertise } from '../../onboarding/role';
import { validateProfileStep } from '../../onboarding/wizard';
import { drawnSubject, v6Home, v6SubjectLabel } from '../../onboarding/v6Subjects';
import { useFeedback } from '../../ui/ActionFeedback';
import { Btn, FieldBox, Stage, T, TitleBar } from '../../ui/v6/kit';
import { LookPreview, useLook } from '../../ui/v6/look';
import { Card, Label, ListRow, Mark, Quiet, Title } from '../../ui/v6/parts';
import { ErrorCard, HereOffline, Loading } from '../../ui/v6/states';
import { Toast } from '../../ui/v6/Toast';
import { Opening } from '../more/Opening';
import { badInviteText, classLine, classSummary, goBack, goNext, screenFor, verifyByCode, type AssignedClass, type BadInvite, type SavedStep, type Screen } from './flow';
import { QuietChip, Seg } from './parts';
import { invitedService, type InviteState } from './service';
import { supabaseProfileStore, type ProfileStore } from './profileStore';
import { useStill } from '../../ui/v6/still';
import type { RpcLike } from './service';

type Props = { token: string; client: RpcLike | null; store?: ProfileStore; onDone: () => void; onClose: () => void; /** Off inside the shell, which shows messages itself. */ toast?: boolean };
type Joined = Extract<InviteState, { academy: string }>;
type View_ = { k: 'loading' } | { k: 'bad'; why: BadInvite } | { k: 'at'; screen: Screen; invite: Joined };
const BLANK: SetupValues = { role: 'teacher', owner: '', callName: '', gender: '', expertise: [], otherSubject: '', iso: 'IN', phone: '', academy: '', finish: '' };

export function InvitedFlow(props: Props) {
  // Until the coach says what they teach, the screens wear the inviting academy's subject.
  const [subject, setSubject] = useState<string | null>(null);
  const home = v6Home(subject ? [subject] : []);
  return subject ? <LookPreview coach={{ subject: home, home }}><Path {...props} onSubject={setSubject} /></LookPreview> : <Path {...props} onSubject={setSubject} />;
}
function Path({ token, client, store = supabaseProfileStore, onDone, onClose, toast = true, onSubject }: Props & { onSubject: (code: string) => void }) {
  const [view, setView] = useState<View_>({ k: 'loading' }), [busy, setBusy] = useState(false), [problem, setProblem] = useState('');
  const [v, setV] = useState<SetupValues>(BLANK), [touched, setTouched] = useState<ReadonlySet<string>>(new Set()), [saveError, setSaveError] = useState<SetupErrors>({});
  const [classes, setClasses] = useState<AssignedClass[] | null | undefined>(undefined);
  const [profile, setProfile] = useState<'loading' | 'ready' | 'failed'>('loading');
  const edited = useRef(false), lock = useRef(false), feedback = useFeedback(), hiddenOther = useRef(false);

  // What the coach already told us, then the name the owner typed for them. Never overwrites typing.
  const loadProfile = useCallback(async ({ suggestedName, subject: taught }: Joined) => {
    setProfile('loading');
    let known: Partial<SetupValues> | null;
    try { const found = await store.load(); if (found) { const { hiddenOther: held, ...values } = found; hiddenOther.current = !!held; known = values; } else known = null; } catch { setProfile('failed'); return; }
    // Before they say what they teach, it is the inviting academy's subject: chosen for them and theirs to change (QA-DEF-14001).
    const first = drawnSubject(taught) || v6SubjectLabel(taught) ? [taught] : [];
    if (!edited.current) setV(prev => ({ ...prev, ...known, owner: known?.owner || suggestedName, expertise: known?.expertise?.length ? known.expertise : first }));
    setProfile('ready');
  }, [store]);
  const load = useCallback(async () => {
    setView({ k: 'loading' });
    const s = await invitedService.state(client, token);
    if (!('academy' in s)) { setView({ k: 'bad', why: s.status }); return; }
    const screen: Screen = s.status === 'joined' && s.step ? screenFor(s.step) : 'invite';
    if (screen === 'done') { onDone(); return; }
    setView({ k: 'at', screen, invite: s });
    await loadProfile(s);
  }, [client, token]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { void load(); }, [load]);

  const { t, c } = useLook(), still = useStill(view.k === 'at' ? view.screen : view.k);
  const subject = view.k === 'at' ? v.expertise[0] ?? view.invite.subject : null;
  useEffect(() => { if (subject) onSubject(subject); }, [subject, onSubject]);

  /** One action at a time; a double tap does nothing. */
  async function once(work: () => Promise<void>) {
    if (lock.current) return; lock.current = true; setBusy(true); setProblem('');
    try { await work(); } finally { lock.current = false; setBusy(false); }
  }
  const show = (screen: Screen) => { setProblem(''); setView(x => x.k === 'at' ? { ...x, screen } : x); };
  /** Saves where the coach is, then moves. A failed save keeps them here. */
  const move = (to: SavedStep) => once(async () => {
    const here = still(), ok = await invitedService.saveStep(client, token, to); if (!here()) return; // gone back meanwhile: not pulled on
    if (!ok) { setProblem(t('a_invite.not-saved')); return; }
    if (to === 'done') onDone(); else show(screenFor(to));
  });
  const accept = () => once(async () => {
    const at = await invitedService.accept(client, token);
    if (at === 'done') { onDone(); return; }
    const s = await invitedService.state(client, token);
    if (at) {
      // The name the owner typed comes with the joined state, not with the invitation: take it now (QA-DEF-13345).
      if ('academy' in s) { const joined = s; setView(x => x.k === 'at' ? { ...x, invite: joined } : x); await loadProfile(joined); }
      show(at === 'verify' ? goNext('invite') : screenFor(at)); return;
    }
    if ('academy' in s) setProblem(t('a_invite.not-joined')); else setView({ k: 'bad', why: s.status });
  });
  const loadClasses = useCallback(async () => { setClasses(undefined); setClasses(await invitedService.classes(client, token)); }, [client, token]);
  const screen = view.k === 'at' ? view.screen : null;
  useEffect(() => { if (screen === 'classes') void loadClasses(); }, [screen, loadClasses]);

  const frame = (testID: string, title: string, sub: string, onBack: () => void, body: React.ReactNode) =>
    <Stage testID={testID} glow={c.glow} base={c.base}>
      <TitleBar title={title} sub={sub} onBack={onBack} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 6, paddingHorizontal: 16, paddingBottom: 22 }}><HereOffline />{body}</ScrollView>
      {toast && <Toast />}
    </Stage>;
  /** V6's screen that could not load. V6 draws none for the invited steps, which have no bottom bar: Back and the way on stay. */
  const broken = (testID: string, onBack: () => void, retry: () => void, more?: React.ReactNode) => frame(testID, t('shell.error-screen'), '', onBack, <><ErrorCard onRetry={retry} />{more}</>);
  const note = !!problem && <T accessibilityRole="alert" size={13} weight={600} color={c.bad} style={{ marginTop: 10 }}>{problem}</T>;
  const primary = (title: string, onPress: () => void, top = 0) => <Btn kind="main" title={title} disabled={busy} onPress={onPress} style={{ marginTop: top }} />;

  if (view.k === 'loading') return <Opening />;
  if (view.k === 'bad' && view.why === 'offline') return broken('v6-invite-bad', onClose, () => { void load(); }, <Btn title={t('a_invite.close')} onPress={onClose} style={{ marginTop: 11 }} />);
  if (view.k === 'bad') return frame('v6-invite-bad', t('a_invite.your-invitation'), t('a_invite.from-your-academy'), onClose, <>
    <Card><T accessibilityRole="alert">{badInviteText(view.why, t)}</T></Card>
    {primary(t('a_invite.close'), onClose)}
  </>);

  const { invite } = view, back = () => show(goBack(view.screen));
  if (view.screen === 'invite') return frame('v6-invite', t('a_invite.your-invitation'), t('a_invite.from-your-academy'), () => { if (invite.status === 'joined') show(goNext('invite')); else onClose(); }, <>
    <Card next>
      <Label>{t('a_invite.invited-by')}</Label>
      <Title size={22} style={{ marginVertical: 4 }}>{invite.academy}</Title>
      <Quiet>{t('a_invite.owner-owner-role-coach', { owner: invite.owner })}</Quiet>
      <Quiet style={{ marginTop: 8 }}>{t('a_invite.you-will-join-their-workspace-you-will-not-g')}</Quiet>
    </Card>
    {primary(t(verifyByCode() ? 'a_invite.accept-and-verify-my-number' : 'a_invite.accept'), () => { void accept(); }, 11)}
    {note}
    <Quiet style={{ marginTop: 10 }}>{t('a_invite.not-expecting-this-close-the-page-nothing-is')}</Quiet>
  </>);
  // OD-5: out of the live path while VERIFY_BY_CODE is off (flow.ts). It sends and checks nothing and claims nothing.
  if (view.screen === 'verify') return frame('v6-verify', t('a_verify.verify-your-number'), t('common.step-1-of-3'), back,
    <VerifyBody>{primary(t('a_verify.verify'), () => { void move('role'); })}{note}</VerifyBody>);
  if (view.screen === 'role') return frame('v6-role', t('a_role.your-role'), t('common.step-2-of-3'), back, <>
    <Seg at={2} label={t('common.step-2-of-3')} below={0} />
    <Card><Title>{t('a_role.coach-at-academy', { academy: invite.academy })}</Title>
      <Quiet style={{ marginTop: 6 }}>{t('a_role.you-teach-the-batches-assigned-to-you-the-ow')}</Quiet></Card>
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 4, minHeight: 36.5, marginTop: 11 }}>
      <Quiet>{t('a_role.not-right')}</Quiet>
      <QuietChip title={t('a_role.ask-the-owner-to-change-it')} disabled={busy} onPress={() => { void once(async () => {
        const ok = await invitedService.askRoleChange(client, token);
        feedback.show({ kind: ok ? 'success' : 'error', title: '', message: t(ok ? 'a_role.request-sent' : 'a_role.request-failed'), source: 'v6-invited', ...(ok ? { autoDismissMs: 2300 } : {}) });
      }); }} />
    </View>
    {primary(t('a_role.looks-right'), () => { void move('profile'); }, 10)}
    {note}
  </>);
  if (view.screen === 'profile' && profile === 'failed') return broken('v6-profile-wait', back, () => { void loadProfile(invite); });
  if (view.screen === 'profile' && profile !== 'ready') return frame('v6-profile-wait', t('common.your-profile'), t('common.step-3-of-3'), back, <Loading />);
  if (view.screen === 'profile') {
    const valid = validateProfileStep(v, t), errors: SetupErrors = { ...saveError };
    if (!valid.ok) for (const k of ['name', 'expertise'] as const) if (touched.has(k) && valid.errors[k]) errors[k] = valid.errors[k];
    const touch: Touch = f => setTouched(t => t.has(f) ? t : new Set(t).add(f));
    return <SetupV6 step="profile" at={3} v={v} errors={errors} touch={touch} busy={busy} suggestions={[]}
      set={patch => { setSaveError({}); edited.current = true; setV(prev => ({ ...prev, ...patch })); }}
      onPickSubject={code => { const r = toggleExpertise(v.expertise, code, v.role); if (r.refused) return false;
        // Three shown subjects leave no room for the one held back: say so, rather than drop it without a word.
        if (hiddenOther.current && r.next.length === 3 && v.expertise.length === 2) feedback.show({ kind: 'info', title: '', message: t('a_profile.other-replaced'), source: 'v6-invited' });
        edited.current = true; setV(prev => ({ ...prev, expertise: r.next })); return true; }}
      link={{ client: null as never, initialToken: null, linkedName: null, onLinked: () => undefined }} onBack={back}
      onNext={() => { setTouched(new Set(['name', 'expertise'])); if (!valid.ok) return; void once(async () => {
        const here = still(), kept = await store.save(valid.value); if (!here()) return;
        const on = kept && await invitedService.saveStep(client, token, 'classes'); if (!here()) return;
        if (!on) { setSaveError({ name: t('a_invite.not-saved') }); return; }
        show('classes');
      }); }} />;
  }
  const onward = <>{primary(t('a_assigned.set-up-my-space'), () => { void move('done'); }, 10)}{note}</>;
  if (classes === null) return broken('v6-assigned', back, () => { void loadClasses(); }, onward); // the coach may go on without the list, as before
  return frame('v6-assigned', t('a_assigned.your-classes'), t('a_assigned.set-up-by-your-academy'), back, <>
    {classes === undefined ? <Loading />
      : !classes.length ? <Card><T>{t('a_assigned.none-yet')}</T></Card>
      : <><Card next>
          <Label>{t('a_assigned.ready-when-you-are')}</Label>
          <Title>{classSummary(classes, t)}</Title>
          <Quiet>{t('a_assigned.already-created-no-typing-needed')}</Quiet></Card>
        <View style={{ marginTop: 11 }}>{classes.map((x, i) => <ListRow key={`${x.name}|${i}`} lead={<Mark>🗓</Mark>} title={x.name} sub={classLine(x, t)}/>)}</View></>}
    {classes !== undefined && onward}
  </>);
}
function VerifyBody({ children }: React.PropsWithChildren) {
  const [mobile, setMobile] = useState(''), [code, setCode] = useState(''), { t } = useLook();
  return <><Seg at={1} label={t('common.step-1-of-3')} />
    <FieldBox label={t('a_verify.mobile-number')} labelLine={18.2} value={mobile} onChangeText={setMobile} keyboardType="phone-pad" autoComplete="tel" maxLength={20} />
    <View style={{ height: 10 }} />
    <FieldBox label={t('a_verify.code')} labelLine={18.2} value={code} onChangeText={setCode} keyboardType="number-pad" maxLength={8} />
    <View style={{ height: 10 }} />{children}</>;
}
