// Onboarding v2 W3: the three-step set-up after sign-up. Shell (A6, A7): ShellHeader with Back, thin Stepper "Step n of 3" (no labels), scrolling body,
// sticky full-width Continue that stays disabled until the step is valid. Step 1 profile, Step 2 academy name + inline link to another academy.
// Step 3 (the Launchpad) is not rendered here: leaving Step 2 creates the academy and AuthGate mounts it through HomeGateMount (ONB W3b). Back is hidden on
// Step 3 on purpose (D-ONB-32): the academy already exists, so there is nothing to go back and re-create.
// Drafts (A12): auto-saved per signed-in user, restored on reopen, cleared on completion and on "Back to sign in". The onboarding step is also saved on the
// server (coach_onboarding_set) when that function exists; a missing function never blocks. Reopen (CP-A2): a saved profile resumes at step 2.
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { isPractice } from '../auth/googleAuth';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Text } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { ShellHeader } from '../ui/ShellHeader';
import { Stepper } from '../ui/Stepper';
import { StickyActionBar } from '../ui/StickyActionBar';
import { ActionFeedback, useFeedback } from '../ui/ActionFeedback';
import { useAuth, safeAuthFailure } from '../auth/AuthProvider';
import { supabase } from '../auth/client';
import { deviceStorage } from '../deviceStorage';
import { peekCoachInvite } from '../spaces/inviteCapture';
import { suggestNames } from './profile';
import { EXPERTISE_OPTIONS } from './profile';
import { askLocationOnce, markLocationUsed, takePendingLocation } from './location';
import { OTHER_SUBJECT, academyStepTitle, clampExpertise, isRoleKind, toggleExpertise, type RoleKind } from './role';
import { buildAcademyNames, validateOtherSubject } from './academyNaming';
import { DEFAULT_ISO, deviceIso } from './phone';
import { WIZARD_STEPS, furthest, previousStep, resumeStep, serverStepFor, stepFromServer, stepIndex, type WizardStep } from './steps';
import { LISTED_SUBJECT_LABELS, validateAcademyStep, validateProfileStep } from './wizard';
import { AcademyStep, ProfileStep, type SetupErrors, type SetupValues, type Touch } from './SetupSteps';
import { onboardingDrafts } from './draftsDevice';
import { fromDraftValues, toDraftValues } from './wizardDraft';
import { noteStepThree, rememberSubject, setOnboardingStep } from './homeGate';
import { subjectLabel } from './launchpadModel';
import { coachV6 } from '../ui/v6/flag';
import { SetupV6 } from './SetupV6';
import { Ask } from '../ui/v6/Sheet';
import { useLook } from '../ui/v6/look';
import { v6AcademyName, v6SubjectLabel } from './v6Subjects';

const MISSING_FN = new Set(['PGRST202', '42883']);
const DRAFT_DELAY_MS = 350;
const EMPTY: SetupValues = { role: '', owner: '', callName: '', gender: '', expertise: [], otherSubject: '', iso: DEFAULT_ISO, phone: '', academy: '', finish: '' };
const LABEL_OF = new Map(EXPERTISE_OPTIONS.map(o => [o.code, o.label]));

function subjectLabels(v: Pick<SetupValues, 'expertise' | 'otherSubject'>): string[] {
  const out: string[] = [];
  for (const code of v.expertise) {
    if (code === OTHER_SUBJECT) { const o = validateOtherSubject(v.otherSubject, LISTED_SUBJECT_LABELS); if (o.ok) out.push(o.value); }
    else { const l = LABEL_OF.get(code) ?? v6SubjectLabel(code); if (l) out.push(l); }
  }
  return out;
}
const signature = (v: SetupValues) => JSON.stringify([v.role, v.owner.trim(), v.callName.trim(), v.gender, v.expertise, v.otherSubject.trim(), v.iso, v.phone.trim()]);
const pick = (all: SetupErrors, touched: ReadonlySet<string>): SetupErrors => { const o: SetupErrors = {}; for (const k of Object.keys(all) as (keyof SetupErrors)[]) if (touched.has(k)) o[k] = all[k]; return o; };

export function SetupWizard() {
  const look6 = coachV6(); // V6 look and rules; saving, drafts and resuming are the same for both
  const styled = (n: string) => (look6 ? v6AcademyName(n) : n);
  const auth = useAuth();
  const feedback = useFeedback();
  const uid = auth.session?.user.id ?? '';
  const [step, setStep] = useState<WizardStep>('profile');
  const [v, setV] = useState<SetupValues>(() => ({ ...EMPTY, iso: deviceIso() }));
  const [academyEdited, setAcademyEdited] = useState(false);
  const [touched, setTouched] = useState<ReadonlySet<string>>(new Set());
  const [serverError, setServerError] = useState<SetupErrors>({});
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const [linkedName, setLinkedName] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false), { t } = useLook(); // V6: Back on the first step asks before signing out (QA-DEF-13335)
  const [inviteToken] = useState<string | null>(() => peekCoachInvite()); // a link opened before sign-up (S16)
  const loaded = useRef(false); // the person already typed: a late restore must not overwrite it
  const savedSig = useRef<string | null>(null);
  const editedRef = useRef(false);

  // Reopen: saved profile row, server step and same-device draft; the furthest step wins. Base columns first: the extra columns may not exist until their candidate is applied.
  useEffect(() => {
    let live = true;
    void (async () => {
      let hasProfile = false, base: Partial<SetupValues> = {}, serverStep: WizardStep | null = null, draftStep: WizardStep | null = null, draftV: SetupValues | null = null, edited = false;
      try {
        const r = await supabase!.from('coach_profile').select('gender,expertise').eq('user_id', uid).maybeSingle();
        const row = r.error ? null : (r.data as { gender?: string; expertise?: string[] } | null);
        // Location: only a person with no saved profile can still use a coarse value, so only then do we ask (never blocks). With a saved profile any stored value is wiped and the device is marked asked.
        if (!row) { if (live && !look6) void askLocationOnce(deviceStorage).catch(() => undefined); }
        else {
          await markLocationUsed(deviceStorage);
          hasProfile = true;
          type Extra = { role_kind?: string | null; call_name?: string | null }; let extra = null as Extra | null;
          try { const e = await supabase!.from('coach_profile').select('role_kind,call_name').eq('user_id', uid).maybeSingle(); extra = e.error ? null : (e.data as Extra | null); } catch { /* columns not applied yet */ }
          base = { gender: row.gender === 'M' || row.gender === 'F' ? row.gender : '', expertise: row.expertise ?? [], role: isRoleKind(extra?.role_kind) ? extra!.role_kind as RoleKind : 'teacher', callName: extra?.call_name ?? '' };
        }
      } catch { if (live && !look6) void askLocationOnce(deviceStorage).catch(() => undefined); /* the table may not exist yet: start at step 1 */ }
      try { const g = await supabase!.rpc('coach_onboarding_get'); if (!g.error && typeof g.data === 'string') serverStep = stepFromServer(g.data); } catch { /* candidate not applied yet */ }
      try {
        const d = uid ? await onboardingDrafts.load(uid) : null;
        if (d) { const r = fromDraftValues(d.values, { ...EMPTY, iso: deviceIso() }); draftV = r.values; edited = r.academyEdited; draftStep = WIZARD_STEPS[d.step - 1]?.key ?? null; }
      } catch { /* a blocked store is a quiet "no draft" */ }
      if (!live) return;
      if (!loaded.current) {
        const merged: SetupValues = { ...EMPTY, iso: deviceIso(), ...base, ...(draftV ? { ...draftV, finish: '' as const } : {}) };
        let target = furthest(furthest(resumeStep(hasProfile), serverStep), draftStep);
        if (target !== 'profile' && merged.expertise.length === 0) target = 'profile'; // nothing to build an academy from
        if (target === 'classes') target = 'academy'; // the server says Step 3 but no academy exists yet (a failed create): ask for the academy again
        if (hasProfile) savedSig.current = signature({ ...merged });
        setV(merged); setAcademyEdited(edited); setStep(target);
      }
      setReady(true);
    })();
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const labels = useMemo(() => subjectLabels(v), [v.expertise, v.otherSubject]); // eslint-disable-line react-hooks/exhaustive-deps
  const names = useMemo(() => buildAcademyNames({ fullName: v.owner, subjects: labels }), [v.owner, labels]);
  const autoName = (next: SetupValues): string => (subjectLabels(next).length ? styled(buildAcademyNames({ fullName: next.owner, subjects: subjectLabels(next) }).default) : '');
  const set = useCallback((patch: Partial<SetupValues>, edited?: 'academy') => {
    loaded.current = true; editedRef.current = true;
    setServerError({});
    if (edited) setAcademyEdited(true);
    setV(prev => {
      const next = { ...prev, ...patch };
      if (patch.role) next.expertise = clampExpertise(next.expertise, patch.role);
      if (!edited && !academyEdited && ('owner' in patch || 'expertise' in patch || 'role' in patch || 'otherSubject' in patch)) next.academy = autoName(next);
      return next;
    });
  }, [academyEdited]); // eslint-disable-line react-hooks/exhaustive-deps
  const touch: Touch = useCallback(field => setTouched(t => (t.has(field) ? t : new Set(t).add(field))), []);
  function pickSubject(code: string) { const r = toggleExpertise(v.expertise, code, v.role); if (!r.refused) set({ expertise: r.next }); }

  // Draft auto-save (A12): as the coach types and between steps. Nothing is written until the coach has typed or moved.
  useEffect(() => {
    if (!ready || !uid || !editedRef.current) return;
    const t = setTimeout(() => { void onboardingDrafts.save(uid, stepIndex(step) + 1, toDraftValues(v, { academyEdited })); }, DRAFT_DELAY_MS);
    return () => clearTimeout(t);
  }, [v, step, academyEdited, ready, uid]);
  // The onboarding step on the server, for resume on another device. Only after the restore, so it never overwrites a further step.
  const markStep = useCallback(async (s: 'launchpad' | 'done' | 'profile' | 'academy') => { try { await supabase!.rpc('coach_onboarding_set', { p_step: s }); } catch { /* candidate not applied yet */ } }, []);
  useEffect(() => { if (ready && editedRef.current) void markStep(serverStepFor(step)); }, [step, ready, markStep]);

  // V6-R-36: V6 never asks who is setting up, so an unanswered role is a teacher (changed later in Settings).
  const profile = validateProfileStep(look6 && !v.role ? { ...v, role: 'teacher' } : v, t);
  const academyErrors = validateAcademyStep(v, !v.owner.trim(), t);
  const shown: SetupErrors = { ...pick(step === 'profile' ? (profile.ok ? {} : profile.errors) : academyErrors, touched), ...serverError };
  const valid = step === 'profile' ? profile.ok : Object.keys(academyErrors).length === 0;

  async function saveProfile(): Promise<boolean> {
    if (!profile.ok) return false;
    const r = profile.value, sig = signature(v);
    if (savedSig.current === sig) return true;
    const pos = await takePendingLocation(deviceStorage);
    const cls = suggestNames({ expertise: r.expertise, otherSubject: r.otherSubject });
    // Gender is optional (A5) but the profile function still needs M or F until its database candidate allows none: without one the profile stays in the draft only.
    if (r.gender || look6) { // V6 saves a profile without a gender too (202612231300_v6_profile.sql)
      const stored = await supabase!.rpc('save_coach_profile', { p_gender: r.gender, p_expertise: r.expertise, p_phone: r.national10, p_class_name: cls.className || null, p_lat: pos?.lat ?? null, p_lng: pos?.lng ?? null });
      // The profile function ships with its database candidate; until it is applied the set-up still continues.
      if (stored.error && !MISSING_FN.has(String((stored.error as { code?: string }).code))) { setServerError({ name: safeAuthFailure('ACADEMY_FAILURE', t(look6 ? 'a_invite.not-saved' : 'b_profile.not-saved')) }); return false; }
      // The name kids and parents use goes with this one: an answer that says no is an answer, only a missing function is passed over.
      const extras = await Promise.resolve(supabase!.rpc('save_coach_profile_extras', { p_role_kind: r.role, p_call_name: r.callName, p_phone_e164: r.e164 })).catch((error: unknown) => ({ error }));
      if (extras?.error && !MISSING_FN.has(String((extras.error as { code?: string }).code))) { setServerError({ name: safeAuthFailure('ACADEMY_FAILURE', t(look6 ? 'a_invite.not-saved' : 'b_profile.not-saved')) }); return false; }
    }
    await markLocationUsed(deviceStorage); // always: the coarse value (if any) now lives in the profile; wipe the device copy and any denial record
    savedSig.current = sig;
    return true;
  }
  // ONB W3b: leaving Step 2 creates the academy (so a coach who reloads or signs in elsewhere resumes at Step 3, the Launchpad, mounted by AuthGate
  // through HomeGateMount) and saves the server step. No first batch is created here: only the coach's own class or students pass the Home gate.
  const academyMade = useRef(false);
  async function createOwnAcademy() {
    if (!academyMade.current) {
      const made = await supabase!.rpc('create_academy', { academy_name: v.academy.replace(/\s+/g, ' ').trim(), owner_name: v.owner.replace(/\s+/g, ' ').trim() });
      if (made.error) throw made.error;
      academyMade.current = true;
    }
    await rememberSubject(deviceStorage, subjectLabel(v.expertise, v.otherSubject));
    await setOnboardingStep((fn, args) => supabase!.rpc(fn, args), 'launchpad');
    try { if (uid) await onboardingDrafts.clear(uid); } catch { /* ignore */ } // the academy exists now: this wizard is never shown again for it
    noteStepThree(uid); auth.refreshAcademy();
  }
  async function next() {
    if (busy) return;
    setBusy(true);
    try {
      if (step === 'profile') { setTouched(t => new Set([...t, 'role', 'name', 'expertise', 'phone'])); if (await saveProfile()) setStep('academy'); return; }
      if (step === 'academy') {
        setTouched(t => new Set([...t, 'academy', 'name']));
        if (Object.keys(academyErrors).length) return;
        try { await createOwnAcademy(); } catch { setServerError({ academy: safeAuthFailure('ACADEMY_FAILURE', t('b_academy.not-saved')) }); }
        return;
      }
    } catch { setServerError({ name: safeAuthFailure('ACADEMY_FAILURE', t(look6 ? 'a_invite.not-saved' : 'b_profile.not-saved')) }); }
    finally { setBusy(false); }
  }
  async function leave() { try { await onboardingDrafts.clearAll(); } catch { /* ignore */ } void auth.logout({ keepDrafts: true }); }

  const back = previousStep(step);
  const title = step === 'profile' ? 'Your teaching profile' : academyStepTitle(v.role);

  if (look6) return <><SetupV6 step={step === 'profile' ? 'profile' : 'academy'} v={v} set={set} errors={shown} touch={touch} busy={busy} onPickSubject={code => { const r = toggleExpertise(v.expertise, code, v.role); if (r.refused) return false; if (r.next.length) set({ expertise: r.next }); return true; }}
    suggestions={names.alternates.map(styled)} link={{ client: supabase as never, initialToken: inviteToken, linkedName, onLinked: setLinkedName, onUnlinked: () => setLinkedName(null) }}
    onBack={() => { if (busy) return; if (back) setStep(back); else setLeaving(true); }} onNext={() => { void next(); }} />
    <Ask visible={leaving} title={t('b_profile.leave-title')} message={t(isPractice(auth.session) ? 'auth.practice-message' : 'b_profile.leave-message')} yes={t('b_profile.leave-stay')} no={t('b_profile.leave-sign-out')}
      onYes={() => setLeaving(false)} onClose={() => setLeaving(false)} onNo={() => { setLeaving(false); void leave(); }} /></>;
  return <SafeAreaView style={s.safe} edges={['top', 'left', 'right']}><ActionFeedback />
    <View style={s.header} testID="setup-header">
      <ShellHeader backLabel={back ? 'Back' : 'Back to sign in'} onBack={() => { if (busy) return; if (back) setStep(back); else void leave(); }} />
      <Stepper step={stepIndex(step) + 1} />
    </View>
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
        <Text accessibilityRole="header" style={s.title}>{title}</Text>
        {step === 'profile' ? <ProfileStep v={v} set={set} errors={shown} touch={touch} onPickSubject={pickSubject} />
          : <AcademyStep v={v} set={set} errors={shown} touch={touch} suggestions={names.alternates.slice()} askName={!v.owner.trim()} link={{ client: supabase as never, initialToken: inviteToken, linkedName, onLinked: setLinkedName }} />}
      </ScrollView>
      <StickyActionBar valid={valid} busy={busy} label="Continue" onPress={() => { void next(); }} />
    </KeyboardAvoidingView></SafeAreaView>;
}
const s = StyleSheet.create({
  safe: { flex: 1, backgroundColor: c.background }, fill: { flex: 1 },
  header: { width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 16, paddingTop: 4, paddingBottom: 10, gap: 10 },
  page: { width: '100%', maxWidth: 520, alignSelf: 'center', padding: 16, gap: 14, flexGrow: 1 },
  title: { color: c.white, fontSize: 20, lineHeight: 25, fontWeight: '700', letterSpacing: -0.5 },
});
