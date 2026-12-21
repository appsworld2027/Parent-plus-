// FB16 UX onboarding: the guided set-up after sign-up (Your profile, Your academy, Classes). Replaces the single AcademySetup form.
// Reopen (CP-A2): a saved profile resumes at step 2. The academy row is created only when step 3 finishes.
import React, { useEffect, useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { SmallBackButton } from '../ui/SmallBackButton';
import { ActionFeedback, useFeedback } from '../ui/ActionFeedback';
import { useAuth, safeAuthFailure } from '../auth/AuthProvider';
import { supabase } from '../auth/client';
import { deviceStorage } from '../deviceStorage';
import { saveBatch } from '../roster/service';
import { CoachInviteScreen } from '../spaces/CoachInviteScreen';
import { peekCoachInvite } from '../spaces/inviteCapture';
import { extractInviteLink } from './inviteText';
import { suggestNames, suggestSetup } from './profile';
import { askLocationOnce, markLocationUsed, takePendingLocation } from './location';
import { OTHER_SUBJECT, academyStepTitle, clampExpertise, isRoleKind, toggleExpertise } from './role';
import { suggestAcademyNames } from './nameSuggestions';
import { DEFAULT_ISO } from './phone';
import { nextStep, previousStep, progressText, resumeStep, type WizardStep } from './steps';
import { validateAcademyStep, validateFinishStep, validateProfileStep } from './wizard';
import { AcademyStep, ClassesStep, ProfileStep, type SetupErrors, type SetupValues } from './SetupSteps';
import { MilestoneBar } from './MilestoneBar';
import { setStartScan } from './handoff';

const MISSING_FN = new Set(['PGRST202', '42883']);
const EMPTY: SetupValues = { role: '', owner: '', callName: '', gender: '', expertise: [], otherSubject: '', iso: DEFAULT_ISO, phone: '', academy: '', finish: '' };

export function SetupWizard() {
  const auth = useAuth();
  const feedback = useFeedback();
  const [step, setStep] = useState<WizardStep>('profile');
  const [v, setV] = useState<SetupValues>(EMPTY);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [errors, setErrors] = useState<SetupErrors>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [linkOpen, setLinkOpen] = useState(false);
  const [linkText, setLinkText] = useState('');
  const [linkToken, setLinkToken] = useState<string | null>(null);
  const [linked, setLinked] = useState(false);
  const [inviteFound, setInviteFound] = useState(false); // FB19 C09: the person arrived through an academy link
  useEffect(() => { const t = peekCoachInvite(); if (t) { setInviteFound(true); setLinkText(`?coach_invite=${t}`); } }, []);
  const loaded = useRef(false);

  // Reopen at the next step. Base columns first: the extra columns may not exist until their candidate is applied.
  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const r = await supabase!.from('coach_profile').select('gender,expertise').eq('user_id', auth.session!.user.id).maybeSingle();
        const row = r.error ? null : (r.data as { gender?: string; expertise?: string[] } | null);
        // Location: only a person with no saved profile can still use a coarse value, so only then do we ask (never blocks). With a saved profile any stored value is wiped and the device is marked asked.
        if (!row) { if (live) void askLocationOnce(deviceStorage).catch(() => undefined); return; }
        await markLocationUsed(deviceStorage);
        if (!live) return;
        type Extra = { role_kind?: string | null; call_name?: string | null }; let extra = null as Extra | null;
        try { const e = await supabase!.from('coach_profile').select('role_kind,call_name').eq('user_id', auth.session!.user.id).maybeSingle(); extra = e.error ? null : (e.data as Extra | null); } catch { /* columns not applied yet */ }
        if (!live || loaded.current) return;
        setSaved(true); setStep(resumeStep(true));
        setV(p => ({ ...p, gender: row.gender ?? '', expertise: row.expertise ?? [], role: isRoleKind(extra?.role_kind) ? extra!.role_kind as SetupValues['role'] : 'teacher', callName: extra?.call_name ?? '' }));
      } catch { if (live) void askLocationOnce(deviceStorage).catch(() => undefined); /* the table may not exist yet: start at step 1 */ }
    })();
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const suggestions = suggestAcademyNames({ fullName: v.owner, expertise: v.expertise, otherSubject: v.otherSubject });
  function set(patch: Partial<SetupValues>, edited?: 'academy') {
    loaded.current = true;
    const mark = new Set(touched); if (edited) mark.add(edited);
    setTouched(mark);
    setErrors(e => { const n = { ...e }; for (const k of Object.keys(patch)) { delete n[(k === 'owner' ? 'name' : k === 'callName' ? 'name' : k === 'otherSubject' ? 'expertise' : k === 'iso' ? 'phone' : k) as keyof SetupErrors]; } return n; });
    setV(prev => {
      const next = { ...prev, ...patch };
      if (patch.role) next.expertise = clampExpertise(next.expertise, patch.role);
      if ('owner' in patch || 'expertise' in patch || 'role' in patch || 'otherSubject' in patch) {
        const sug = suggestSetup(next); const names = suggestAcademyNames({ fullName: next.owner, expertise: next.expertise, otherSubject: next.otherSubject });
        if (!mark.has('academy')) next.academy = names[0] ?? sug.academy;
      }
      return next;
    });
  }
  function pickSubject(code: string) {
    const r = toggleExpertise(v.expertise, code, v.role);
    if (r.refused) { setErrors(e => ({ ...e, expertise: `Choose up to ${v.role === 'owner' || v.role === 'both' ? 10 : 3} subjects.` })); return; }
    set({ expertise: r.next });
  }

  async function saveProfile(): Promise<boolean> {
    const r = validateProfileStep(v);
    setErrors(r.ok ? {} : r.errors);
    if (!r.ok) return false;
    if (saved) return true;
    const pos = await takePendingLocation(deviceStorage);
    const names = suggestNames({ expertise: r.value.expertise, otherSubject: r.value.otherSubject });
    const stored = await supabase!.rpc('save_coach_profile', { p_gender: r.value.gender, p_expertise: r.value.expertise, p_phone: r.value.national10, p_class_name: names.className || null, p_lat: pos?.lat ?? null, p_lng: pos?.lng ?? null });
    // The profile function ships with its database candidate; until it is applied the set-up still continues.
    if (stored.error && !MISSING_FN.has(String((stored.error as { code?: string }).code))) { setErrors({ name: safeAuthFailure('ACADEMY_FAILURE', 'Your profile could not be saved. Your entries are still here; try again.') }); return false; }
    try { await supabase!.rpc('save_coach_profile_extras', { p_role_kind: r.value.role, p_call_name: r.value.callName, p_phone_e164: r.value.e164 }); } catch { /* extras candidate not applied yet */ }
    await markLocationUsed(deviceStorage); // always: the coarse value (if any) now lives in the profile; wipe the device copy and any denial record
    setSaved(true);
    return true;
  }
  async function finish() {
    const made = await supabase!.rpc('create_academy', { academy_name: v.academy.trim(), owner_name: v.owner.trim() });
    if (made.error) throw made.error;
    const academyId = (made.data as { id?: string } | null)?.id, id = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto?.randomUUID?.();
    const batch = suggestNames({ expertise: v.expertise, otherSubject: v.otherSubject }).batchName || 'Batch 1';
    if (academyId && id && batch) { try { await saveBatch(academyId, { id, name: batch, room: '', fee: '' }); } catch { /* the first batch can be added later; set-up is done */ } }
    if (academyId && v.finish === 'students') await setStartScan(deviceStorage, academyId);
    feedback.show({ kind: 'success', title: 'You are all set', message: 'Your profile and academy were saved. Opening your home…', source: 'academy-created' });
    auth.refreshAcademy();
  }
  async function next() {
    if (busy) return;
    setBusy(true);
    try {
      if (step === 'profile') { if (await saveProfile()) setStep('academy'); return; }
      if (step === 'academy') { const e = validateAcademyStep(v, !v.owner.trim()); setErrors(e); if (!Object.keys(e).length) setStep('classes'); return; }
      const e = { ...validateFinishStep(v), ...validateAcademyStep(v, !v.owner.trim()) }; setErrors(e);
      if (!Object.keys(e).length) await finish();
    } catch { setErrors(e => ({ ...e, ...(step === 'classes' ? { finish: safeAuthFailure('ACADEMY_FAILURE', 'Your academy could not be saved. Your entries are still here; try again.') } : { name: safeAuthFailure('ACADEMY_FAILURE', 'Your profile could not be saved. Your entries are still here; try again.') }) })); }
    finally { setBusy(false); }
  }
  function onLinkText(raw: string) { // FB19 C09: a pasted WhatsApp message is reduced to the link in it
    const found = extractInviteLink(raw);
    setLinkText(found && raw.trim() !== found.text ? found.text : raw); setErrors(e => ({ ...e, link: undefined }));
  }
  function openLink() {
    const found = extractInviteLink(linkText);
    if (!found) { setErrors(e => ({ ...e, link: 'That invite link is not valid. Paste the whole message or the link you were sent.' })); return; }
    setErrors(e => ({ ...e, link: undefined })); setLinkToken(found.token);
  }
  function skipLink() { setLinkOpen(false); setLinkToken(null); setErrors(e => ({ ...e, link: undefined })); }

  const back = previousStep(step), last = nextStep(step) === null;
  const body = linkOpen
    ? <View style={s.linkBox}>
        {linkToken ? <CoachInviteScreen key={linkToken} token={linkToken} onDone={() => { setLinked(true); setLinkOpen(false); setLinkToken(null); }} onClose={() => { setLinkOpen(false); setLinkToken(null); }} />
          : <><Text accessibilityRole="header" style={s.title}>Join an academy with an invite</Text>
            <Text style={s.body}>Paste the whole WhatsApp message from the academy, or just the invite link. We pick the link out of the message and put it in the box.</Text>
            <TextInputBox value={linkText} onChange={onLinkText} />
            {!!extractInviteLink(linkText) && !errors.link && <Text style={s.found}>Invite link found. Tap Open invite.</Text>}
            <Text accessibilityRole="alert" style={[s.errorLine, !errors.link && { display: 'none' }]}>{errors.link ?? ''}</Text>
            <View style={s.footerRow}><Pressable accessibilityRole="button" onPress={skipLink} style={s.back}><Text style={s.backText}>Skip and continue</Text></Pressable>
              <Pressable accessibilityRole="button" onPress={openLink} style={s.next}><Text style={s.nextText}>Open invite</Text></Pressable></View></>}
      </View>
    : step === 'profile' ? <><Text accessibilityRole="header" style={s.title}>Your teaching profile</Text><ProfileStep v={v} set={set} errors={errors} onPickSubject={pickSubject} /></>
    : step === 'academy' ? <><Text accessibilityRole="header" style={s.title}>{academyStepTitle(v.role)}</Text><AcademyStep v={v} set={set} errors={errors} suggestions={suggestions} askName={!v.owner.trim()} linked={linked} inviteFound={inviteFound} onLink={() => setLinkOpen(true)} /></>
    : <><Text accessibilityRole="header" style={s.title}>Add your first class or students</Text><ClassesStep v={v} set={set} errors={errors} /></>;

  return <SafeAreaView style={s.safe}><ActionFeedback />
    {!linkOpen && <View style={s.header} testID="setup-header"><SmallBackButton label={back ? 'Back' : 'Back to sign in'} onPress={() => { if (busy) return; if (back) setStep(back); else void auth.logout({ keepDrafts: true }); }} /><Text style={s.stepText}>{progressText(step)}</Text></View>}
    <MilestoneBar step={step} />
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>{body}</ScrollView>
      {!linkOpen && <View style={s.footer}>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => { void next(); }} style={[s.next, busy && { opacity: 0.55 }]}><Text style={s.nextText}>{busy ? 'Saving…' : last ? 'Finish' : 'Next'}</Text></Pressable>
      </View>}
    </KeyboardAvoidingView></SafeAreaView>;
}
function TextInputBox({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return <TextInput accessibilityLabel="Invite link" value={value} onChangeText={onChange} autoCapitalize="none" autoCorrect={false} style={s.input} />;
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background }, fill: { flex: 1 }, page: { width: '100%', maxWidth: 520, alignSelf: 'center', padding: 16, gap: 10, flexGrow: 1 },
  title: { color: c.white, fontSize: 20, lineHeight: 24, fontWeight: '700', letterSpacing: -0.5 }, body: { color: c.muted, fontSize: 13, lineHeight: 18 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingTop: 12, width: '100%', maxWidth: 520, alignSelf: 'center' }, stepText: { fontSize: 12, color: c.sky, fontWeight: '700' },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingHorizontal: 16, paddingVertical: 10, borderTopWidth: 1, borderTopColor: c.border, backgroundColor: c.background, width: '100%', maxWidth: 520, alignSelf: 'center' },
  footerRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  next: { minHeight: 44, paddingHorizontal: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white, marginLeft: 'auto' }, nextText: { color: c.black, fontWeight: '800', fontSize: 14 },
  back: { minHeight: 44, paddingHorizontal: 16, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.raised }, backText: { color: c.white, fontWeight: '800', fontSize: 13.5 },
  linkBox: { gap: 12 }, input: { borderWidth: 1, borderColor: c.border, borderRadius: 10, paddingVertical: 8, paddingHorizontal: 11, minHeight: 40, fontSize: 13, color: c.white, backgroundColor: c.raised },
  found: { color: c.sky, fontSize: 12.5, fontWeight: '700' },
  errorLine: { color: '#B3261E', backgroundColor: '#FFF4C2', paddingVertical: 4, paddingHorizontal: 8, borderRadius: 6, fontSize: 12, alignSelf: 'flex-start' },
});
