import { WorkspaceSwitcher } from '../ui/WorkspaceSwitcher';
import { AssistantGate } from '../staff/AssistantGate';
import { forgetInvite } from '../staff/inviteLink';
import { forgetCoachInvite, peekCoachInvite } from '../spaces/inviteCapture';
import { CoachInviteScreen } from '../spaces/CoachInviteScreen';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';
import { PrototypeIcon } from '../ui/PrototypeIcon';
import { EyeIcon } from './EyeIcon';
import { BrandLogo } from '../ui/BrandLogo';
import { greeting, fieldErrors, missingSteps, helpLine, isReady, type FieldErrors } from './signinCopy';
import { readVisit, markVisited, type Visit } from './visit';
import { SafeAreaView } from 'react-native-safe-area-context';
import { appConfig, devPreviewEnabled } from '../config';
import { ErrorBoundary } from '../ErrorBoundary';
import { useAuth, safeAuthFailure, SESSION_ENDED, LINK_UNUSABLE } from './AuthProvider';
import { deviceStorage } from '../deviceStorage';
import { ProfileFields, type SetupValues } from '../onboarding/ProfileFields';
import { nextSetupStep, suggestSetup, validateProfile } from '../onboarding/profile';
import { requestLocation, type Coarse } from '../onboarding/location';
import { saveBatch } from '../roster/service';

// M07, exact wording from the approved Login contracts.
// M17 and the 60-second wait between confirmation emails. The wait is kept on this device so a reload cannot skip it.
const RESEND_SENT = 'If this email still needs confirming, a new message will arrive.';
const RESEND_KEY = 'parentplus.resend.until.v1';
const codeOf = (e: unknown) => (typeof e === 'object' && e !== null && 'code' in e ? String((e as { code?: unknown }).code) : '');
function authText(code: unknown) { return describeSignInFailure(code).message; }
const SIGNUP_ACCEPTED = 'If this email can be registered, a confirmation message will arrive. Open it on this device. Already have an account? Sign in or reset your password.';
import { authRedirect, supabase } from './client';
import { retryOnceIfTransient } from './retry';
import { AuthMode, PASSWORD_HINT, PASSWORD_WEAK, validateAuth } from './rules';
import { createAccount, describeSignInFailure, recoverOutcome, resendState, restoreResendUntil, resendConfirmation, RESEND_WAIT_MS, AUTH_COPY, verifyRecoveryCode, recoveryResendWaitMs } from './flows';
import { isGoogleAuthOn, startGoogleSignIn } from './googleAuth';
import { openExternal } from './googleOpen';
import { NoConnect } from '../ui/NoConnect';
import { ActionFeedback, useFeedback, useFeedbackMessage } from '../ui/ActionFeedback';

function Button({ title, onPress, disabled = false, soft = false, pressed, notReady = false, hint, flex = false }: { title: string; onPress: () => void; disabled?: boolean; soft?: boolean; pressed?: boolean; notReady?: boolean; hint?: string; flex?: boolean }) {
  const parent = useAuth().module === 'parent';
  // notReady only dims the button: it still answers a tap with help on what is missing (founder, 16 Dec). Not exposed as disabled, so it stays reachable.
  return <Pressable accessibilityRole="button" accessibilityHint={notReady ? hint : undefined} accessibilityState={pressed === undefined ? { disabled } : { disabled, checked: pressed }} disabled={disabled} onPress={onPress}
    style={[s.button, flex && s.flex, soft && s.soft, parent && (soft ? s.parentSoft : s.parentButton), (disabled || notReady) && { opacity: disabled ? 0.55 : 0.5 }]}>
    <Text style={[s.buttonLabel, soft && s.softLabel, parent && (soft ? s.parentText : s.parentButtonText)]}>{title}</Text>
  </Pressable>;
}
// Inline error: red on yellow, directly under the field the user must fix.
// Only the first problem on a screen is announced as an alert (one alert at a time, like the feedback area); the rest are still visible under their fields.
function FieldError({ message, announce = false }: { message?: string; announce?: boolean }) {
  return message ? <Text testID="field-error" {...(announce ? { accessibilityRole: 'alert' as const, role: 'alert' as const } : {})} style={s.fieldError}>{message}</Text> : null;
}
// QA-DEF-1907/2206: Enter in a field presses the screen's primary action (v4).
// Password fields carry their own eye icon (Show/Hide password) inside the field; the screen hides the text again after 5 seconds.
function Field({ label, value, onChange, password = false, email = false, reveal = false, onToggleReveal, hint, onSubmit, max, error, announce = false, below, labelHint }: { label: string; value: string; onChange: (value: string) => void; password?: boolean; email?: boolean; reveal?: boolean; onToggleReveal?: () => void; hint?: 'current-password' | 'new-password'; onSubmit?: () => void; max?: number; error?: string; announce?: boolean; below?: React.ReactNode; labelHint?: string }) {
  const parent = useAuth().module === 'parent';
  const [focus, setFocus] = useState(false);
  return <View testID={`field-${label}`} style={s.field}><View style={s.labelRow}><Text style={[s.label,parent&&s.parentText]}>{label}</Text>{!!labelHint && <Text style={[s.hint,parent&&s.parentText]}>{labelHint}</Text>}</View>
    <View style={[s.inputWrap, focus && s.inputFocus, !!error && s.inputBad]}>
      <TextInput accessibilityLabel={label} value={value} onChangeText={onChange} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)} onSubmitEditing={onSubmit ? () => onSubmit() : undefined} returnKeyType={onSubmit ? 'go' : undefined}
        secureTextEntry={password && !reveal} autoComplete={password ? hint : email ? 'email' : undefined} autoCapitalize={password || email ? 'none' : 'words'} autoCorrect={false}
        keyboardType={email ? 'email-address' : 'default'} style={[s.input, password && s.inputWithEye]} maxLength={max ?? (password ? 1024 : email ? 320 : 100)} />
      {password && !!onToggleReveal && <Pressable accessibilityRole="button" accessibilityLabel={reveal ? 'Hide password' : 'Show password'} accessibilityState={{ checked: reveal }} onPress={onToggleReveal} hitSlop={6} style={s.eye}>
        <EyeIcon off={reveal} size={20} color={c.muted} />
      </Pressable>}
    </View>
    <FieldError message={error} announce={announce} />{below}
  </View>;
}
function Page({ children, signup = false, disabled = false, onBack, compact = false }: React.PropsWithChildren<{ signup?: boolean; disabled?: boolean; onBack?: () => void; compact?: boolean }>) {
  const parent = useAuth().module === 'parent';
  return <SafeAreaView style={[s.safe,parent&&s.parentSafe]}><WorkspaceSwitcher current={parent?'parent':'coach'} signup={signup} disabled={disabled} /><ActionFeedback /><KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
      <View style={s.header}>
        {onBack && <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} hitSlop={8} style={s.back}><PrototypeIcon name="back" size={22} color={c.white} /></Pressable>}
        <View style={[s.brand, compact && s.brandRow]}><BrandLogo size={compact ? 44 : 64} parent={parent} /><Text style={[s.brandName, compact && s.brandNameSmall]}>{parent ? 'Parent Plus' : 'Coach Plus'}</Text></View>
      </View>{children}
    </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}

// Form state is intentionally local: handled request errors retain usable inputs,
// but unsaved values are not durable across app termination. Never log form contents.
function AuthForm({ onPreview, forceRecovery = false }: { onPreview: () => void; forceRecovery?: boolean }) {
  const auth = useAuth();
  const parent = auth.module === 'parent';
  const feedback = useFeedback();
  const [selected, setSelected] = useState<AuthMode>(() => {
    if(Platform.OS==='web'){
      if(/\/(coach|parent)\/signup\/?$/.test(globalThis.location?.pathname??''))return 'signup';
      if(globalThis.location?.pathname==='/auth/recovery')return 'recover';
    }
    return 'login';
  });
  const mode = forceRecovery ? 'updatePassword' : selected;
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [reveal, setReveal] = useState(false);
  const [fe, setFe] = useState<FieldErrors>({});
  const [help, setHelp] = useState('');
  const [visit, setVisit] = useState<Visit | null>(null);
  useEffect(() => { let live = true; void readVisit().then(v => { if (live) setVisit(v); }); return () => { live = false; }; }, []);
  // Passwords hide themselves again 5 seconds after the last reveal or keystroke (founder, 16 Dec).
  useEffect(() => { if (!reveal) return; const t = setTimeout(() => setReveal(false), 5000); return () => clearTimeout(t); }, [reveal, password, confirm]);
  const [sent, setSent] = useState(false);
  const [needsConfirm, setNeedsConfirm] = useState(false);
  // FB16-S5 A3: code entry after the recovery email was sent; the send wait applies in production only.
  const [recoverSent, setRecoverSent] = useState(false);
  const [codeOpen, setCodeOpen] = useState(false);
  const [code, setCode] = useState('');
  const recoverUntil = useRef(0);
  const [until, setUntil] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { void deviceStorage.getItem(RESEND_KEY).then(value => { const t = restoreResendUntil(value, Date.now()); if (t > 0) setUntil(t); }).catch(() => undefined); }, []);
  useEffect(() => {
    if (until <= Date.now()) return;
    setNow(Date.now());
    const timer = setInterval(() => { const current = Date.now(); setNow(current); if (current >= until) clearInterval(timer); }, 1000);
    return () => clearInterval(timer);
  }, [until]);
  const wait = Math.max(0, Math.ceil((until - now) / 1000));
  function startWait() { const t = Date.now() + RESEND_WAIT_MS; setUntil(t); setNow(Date.now()); void deviceStorage.setItem(RESEND_KEY, String(t)).catch(() => undefined); }
  const [busy, setBusy] = useState(false);
  // A ref, not the busy state: two Enter presses in one frame both see the old state value.
  const inFlight = useRef(false);
  // QA-DEF-2802: client back-off. After five wrong passwords in a row, wait 30 s (doubling, up to 5 minutes) before
  // sending another sign-in. The hosted rate limit is a Supabase Auth setting; this only slows a burst from this screen.
  const wrong = useRef(0), backoffUntil = useRef(0);
  const [message, setMessage] = useFeedbackMessage('info', 'Email request completed');
  const [failure, setFailure] = useFeedbackMessage('error', 'Action needs attention');
  function choose(next: AuthMode) { setSelected(next); setRecoverSent(false); setCodeOpen(false); setCode(''); setSent(false); setNeedsConfirm(false); setReveal(false); setPassword(''); setConfirm(''); setMessage(''); setFailure(''); setFe({}); setHelp(''); }
  async function submit() {
    if (busy || inFlight.current) return;
    setMessage(''); setFailure(''); setFe({}); setHelp('');
    const invalid = validateAuth(mode, email, password, confirm);
    if (invalid) { setFe(fieldErrors(mode, email, password, confirm)); if (mode === 'signup' || mode === 'updatePassword') setHelp(helpLine(missingSteps(mode, email, password, confirm))); return; }
    if (!supabase) { setFailure('Sign-in is not available right now. Please contact support.'); return; }
    inFlight.current = true; setBusy(true); feedback.dismiss();
    try {
      if ((mode === 'signup' || mode === 'recover') &&
        (!globalThis.crypto?.getRandomValues || !globalThis.crypto?.subtle?.digest || typeof TextEncoder === 'undefined')) {
        throw new Error('Secure email-link support unavailable');
      }
      if (mode === 'login' && Date.now() < backoffUntil.current) { setFailure(AUTH_COPY.RATE); return; }
      if (mode === 'login') {
        // QA-DEF-2414: one quiet retry when the request itself failed (no service code); a wrong password is never retried.
        const client = supabase, address = email.trim().toLowerCase();
        const result = await retryOnceIfTransient(() => client.auth.signInWithPassword({ email: address, password }));
        if (result.error) {
          if (codeOf(result.error) === 'invalid_credentials' && ++wrong.current >= 5) backoffUntil.current = Date.now() + Math.min(300_000, 30_000 * 2 ** (wrong.current - 5));
          throw result.error;
        }
        wrong.current = 0; void markVisited();
        feedback.show({ kind: 'success', title: 'Signed in', message: 'Your account is connected. Opening your classes…', source: 'auth-sign-in' });
      } else if (mode === 'signup') {
        const made = await createAccount(supabase as never, { email, password, confirm, redirectTo: authRedirect(false, auth.module) });
        if (!made.ok) { const text = safeAuthFailure('AUTH_FAILURE', made.message); if (made.message === PASSWORD_WEAK) setFe({ password: text }); else setFailure(text); return; }
        void markVisited(); setPassword(''); setConfirm(''); setReveal(false); setSent(true); startWait();
      } else if (mode === 'recover') {
        if (Date.now() < recoverUntil.current) { setFailure(AUTH_COPY.RATE); return; }
        const result = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: authRedirect(true,auth.module) });
        // QA-DEF-1909: an account-shaped refusal reads exactly like success (M12); only a rate limit or network failure differs.
        const outcome = recoverOutcome(result.error);
        if (outcome.ok) { setMessage(outcome.message); setRecoverSent(true); recoverUntil.current = Date.now() + recoveryResendWaitMs(appConfig.environment); } else setFailure(safeAuthFailure('AUTH_FAILURE', outcome.message));
      } else {
        const result = await supabase.auth.updateUser({ password });
        if (result.error) throw result.error;
        setPassword(''); setConfirm('');
        // End every other session; this device stays signed in. Best effort: the service may already have done so.
        let othersEnded = false;
        try { othersEnded = !(await supabase.auth.signOut({ scope: 'others' })).error; } catch { /* This device keeps its session. */ }
        feedback.show({ kind: 'success', title: 'Password updated', message: othersEnded ? 'Your new password was saved. Other devices will need to sign in again.' : 'Your new password was saved.', source: 'auth-password' });
        auth.finishRecovery();
      }
    } catch (error) {
      const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : '';
      if (code === 'email_not_confirmed') setNeedsConfirm(true);
      // The whole error, so a 429 with no code still shows RATE (QA-DEF-2802); recovery adds the support path (QA-DEF-3804).
      const text = safeAuthFailure('AUTH_FAILURE', mode === 'recover' ? recoverOutcome(error).message : authText(error)); // recovery never shows RATE (C9)
      // The message goes under the field that needs fixing: an unconfirmed email under Email, a refused sign-in under Password.
      if (code === 'email_not_confirmed') setFe({ email: text }); else if (code === 'invalid_credentials') setFe({ password: text }); else if (code === 'weak_password') setFe({ password: text }); else setFailure(text);
    } finally { inFlight.current = false; setBusy(false); }
  }
  async function google() {
    if (busy || inFlight.current) return;
    setMessage(''); setFailure(''); setFe({});
    if (!supabase) { setFailure('Sign-in is not available right now. Please contact support.'); return; }
    inFlight.current = true; setBusy(true); feedback.dismiss();
    try {
      const r = await startGoogleSignIn(supabase as never, { redirectTo: authRedirect(false, auth.module), open: openExternal });
      if (!r.ok) setFailure(safeAuthFailure('AUTH_FAILURE', r.message));
    } finally { inFlight.current = false; setBusy(false); }
  }
  async function verifyCode() {
    if (busy || inFlight.current) return;
    setMessage(''); setFailure(''); setFe({});
    if (!supabase) { setFailure('Sign-in is not available right now. Please contact support.'); return; }
    inFlight.current = true; setBusy(true); feedback.dismiss();
    try {
      // The code is never logged or kept: a success moves to the new-password screen through the service's recovery event.
      const r = await verifyRecoveryCode(supabase as never, { email, code });
      if (r.ok) setCode(''); else setFailure(safeAuthFailure('AUTH_FAILURE', r.message));
    } finally { inFlight.current = false; setBusy(false); }
  }
  async function resend() {
    if (busy || inFlight.current || wait > 0) return;
    setMessage(''); setFailure(''); setFe({});
    const invalid = validateAuth('recover', email, '', '');
    if (invalid) { setFe({ email: invalid }); return; }
    if (!supabase) { setFailure('Sign-in is not available right now. Please contact support.'); return; }
    inFlight.current = true; setBusy(true); feedback.dismiss();
    try {
      const r = await resendConfirmation(supabase as never, { email, until, now: Date.now(), redirectTo: authRedirect(false, auth.module) });
      if (r.ok) { setMessage(RESEND_SENT); startWait(); }
      else if (r.message) setFailure(safeAuthFailure('AUTH_FAILURE', r.message));
    // resendConfirmation never throws: a send limit gets the same neutral M17 (SI-10), other failures get their mapped message.
    } finally { inFlight.current = false; setBusy(false); }
  }
  const resendButton = <Button title={resendState(until, now).label} onPress={() => { void resend(); }} soft disabled={busy || wait > 0} />;
  // After sign-up the same panel shows for a new and an existing email, so it never reveals who has an account.
  if (sent && mode === 'signup') return <Page signup compact onBack={() => choose('login')}>
    <Text accessibilityRole="header" style={[s.title,parent&&s.parentText]}>Check your email</Text>
    <Text role="status" accessibilityLiveRegion="polite" style={s.notice}>{SIGNUP_ACCEPTED}</Text>
    {!!message && <Text role="status" style={s.notice}>{message}</Text>}
    {!!failure && <FieldError message={failure} />}
    {resendButton}
    <Button title="Back to sign in" onPress={() => choose('login')} soft />
  </Page>;
  const text = greeting(mode, visit ?? 'first', parent);
  const toggleReveal = () => setReveal(value => !value);
  const edit = (key: keyof FieldErrors, set: (v: string) => void) => (value: string) => { set(value); if (fe[key]) setFe(prev => ({ ...prev, [key]: undefined })); if (help) setHelp(''); if (key === 'email') setNeedsConfirm(false); };
  const ready = isReady(mode, email, password, confirm);
  const firstBad = (['email', 'password', 'confirm'] as const).find(k => fe[k]);
  const primaryTitle = busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : mode === 'signup' ? 'Create account' : mode === 'recover' ? 'Send recovery email' : 'Save new password';
  const primary = <Button flex title={primaryTitle} onPress={() => { void submit(); }} disabled={busy} notReady={mode !== 'login' && !ready} hint="Not ready yet. Tap to see what is missing." />;
  const googleOn = (mode === 'login' || mode === 'signup') && isGoogleAuthOn();
  return <Page signup disabled={busy || forceRecovery} compact={mode === 'signup'} onBack={!forceRecovery && mode !== 'login' ? () => choose('login') : undefined}>
    {visit !== null || mode !== 'login'
      ? <View style={s.greet}><Text accessibilityRole="header" style={[s.title,parent&&s.parentText]}>{text.title}</Text>{!(mode === 'signup') && <Text style={[s.body,parent&&s.parentText]}>{text.line}</Text>}</View>
      : <View style={s.greet} />}
    {mode === 'recover' && <Text style={[s.body,parent&&s.parentText]}>{AUTH_COPY.SUPPORT}</Text>}
    {!appConfig.configured && <Text style={s.notice}>Public project settings are missing. The interface is available, but sign-in is not connected.</Text>}
    {!!auth.error && <FieldError message={auth.error} />}
    {!!auth.error && auth.error.startsWith(LINK_UNUSABLE) && mode !== 'recover' && <Button title="Request a new link" onPress={() => { auth.dismissError(); choose('recover'); }} soft />}
    <View style={[s.card,parent&&s.parentCard]}>
      {googleOn && <><Button title="Continue with Google" onPress={() => { void google(); }} soft disabled={busy} /><View style={s.or}><View style={s.orLine} /><Text style={s.orText}>or use email</Text><View style={s.orLine} /></View></>}
      {mode !== 'updatePassword' && <Field label="Email address" email value={email} error={fe.email} announce={firstBad === 'email'} onChange={edit('email', setEmail)} onSubmit={() => { void submit(); }} />}
      {mode !== 'recover' && <Field label={mode === 'updatePassword' ? 'New password' : 'Password'} password reveal={reveal} onToggleReveal={toggleReveal} hint={mode === 'login' ? 'current-password' : 'new-password'} value={password} error={fe.password} announce={firstBad === 'password'} onChange={edit('password', setPassword)} onSubmit={() => { void submit(); }}
        below={mode === 'login' ? <Pressable accessibilityRole="button" accessibilityLabel="Forgot password?" disabled={busy} onPress={() => choose('recover')} style={s.forgot}><Text style={s.forgotText}>Forgot password?</Text></Pressable>
          : undefined} labelHint={mode === 'signup' || mode === 'updatePassword' ? PASSWORD_HINT : undefined} />}
      {(mode === 'signup' || mode === 'updatePassword') && <Field label="Confirm password" password reveal={reveal} onToggleReveal={toggleReveal} hint="new-password" value={confirm} error={fe.confirm} announce={firstBad === 'confirm'} onChange={edit('confirm', setConfirm)} onSubmit={() => { void submit(); }} />}
      {!!failure && <FieldError message={failure} />}
      {!!help && <Text role="status" style={[s.hint,parent&&s.parentText]}>{help}</Text>}
      {mode === 'login' && needsConfirm && resendButton}
      {mode === 'recover' && recoverSent && !codeOpen && <Button title="Enter the code from the email" onPress={() => setCodeOpen(true)} soft disabled={busy} />}
      {mode === 'recover' && recoverSent && codeOpen && <><Field label="Recovery code" value={code} onChange={setCode} onSubmit={() => { void verifyCode(); }} max={12} />
        <Button title="Verify code" onPress={() => { void verifyCode(); }} disabled={busy} /></>}
      {/* The fixed feedback area announces this result; retain inline context after dismissal. */}
      {!!message && <Text style={s.notice}>{message}</Text>}
      {mode === 'login' ? <View style={s.row}>{primary}<Button flex title="Create an account" onPress={() => choose('signup')} soft disabled={busy} /></View>
        : forceRecovery ? <View style={s.row}>{primary}<Button flex title="Cancel" onPress={() => { void (async () => { const failed = await auth.logout({ keepDrafts: true }); if (failed) setFailure(failed); })(); }} soft disabled={busy} /></View>
        : <View style={s.row}><Button flex title="Back to sign in" onPress={() => choose('login')} soft disabled={busy} />{primary}</View>}
    </View>
    {devPreviewEnabled && !forceRecovery && <View style={s.preview}>
      <Text style={[s.hint,parent&&s.parentText]}>Developer preview only. No signed-in records are loaded.</Text>
      <Button title="Explore interface preview" onPress={onPreview} soft />
    </View>}
  </Page>;
}

const ACADEMY_NAME_MAX = 100;
const EMPTY: SetupValues = { owner: '', gender: '', expertise: [], phone: '', academy: '', className: '', batchName: '' };
const MISSING_FN = new Set(['PGRST202', '42883']);
function AcademySetup() {
  const auth = useAuth();
  const feedback = useFeedback();
  const [v, setV] = useState<SetupValues>(EMPTY);
  const [touched, setTouched] = useState<Set<string>>(new Set());
  const [errors, setErrors] = useState<Parameters<typeof ProfileFields>[0]['errors']>({});
  const [location, setLocation] = useState<'idle' | 'on' | 'off'>('idle');
  const coords = useRef<Coarse | null>(null);
  const [saved, setSaved] = useState(false);
  // CP-A2: a known user reopens at the next step. A profile already saved means only the workspace step is left.
  useEffect(() => {
    let live = true;
    void (async () => {
      try {
        const r = await supabase!.from('coach_profile').select('gender,expertise,class_name').eq('user_id', auth.session!.user.id).maybeSingle();
        const row = r.error ? null : (r.data as { gender?: string; expertise?: string[]; class_name?: string | null } | null);
        if (!live || !row || nextSetupStep({ signedIn: true, hasProfile: true, hasWorkspace: false, hasClass: false }) !== 'workspace') return;
        setSaved(true); set({ gender: row.gender ?? '', expertise: row.expertise ?? [], className: row.class_name ?? '' });
      } catch { /* the table may not exist yet: show the full form */ }
    })();
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const [busy, setBusy] = useState(false);
  const [error, setError] = useFeedbackMessage('error', 'Workspace needs attention');
  // Suggestions follow the answers until the user edits that field (CP-A5: suggested, editable before saving).
  function set(patch: Partial<SetupValues>, edited?: 'academy' | 'className' | 'batchName') {
    const mark = new Set(touched); if (edited) mark.add(edited);
    setTouched(mark);
    setV(prev => {
      const next = { ...prev, ...patch };
      if ('owner' in patch || 'expertise' in patch) {
        const sug = suggestSetup(next);
        for (const k of ['academy', 'className', 'batchName'] as const) if (!mark.has(k)) next[k] = sug[k];
      }
      return next;
    });
  }
  async function useLocation() { const got = await requestLocation(); coords.current = got; setLocation(got ? 'on' : 'off'); }
  async function save() {
    if (busy) return;
    const profile = validateProfile({ name: v.owner, gender: v.gender, expertise: v.expertise, phone: v.phone });
    setErrors(profile.ok ? {} : profile.errors);
    if (!profile.ok) { setError(Object.values(profile.errors)[0] ?? 'Check your answers.'); return; }
    if (!v.academy.trim()) { setError('Enter your academy name.'); return; }
    // QA-DEF-2402: refuse a long name with a message instead of cutting it silently (the database keeps 100).
    if (v.academy.trim().length > ACADEMY_NAME_MAX) { setError(`Use up to ${ACADEMY_NAME_MAX} characters for the academy name.`); return; }
    setBusy(true); setError(''); feedback.dismiss();
    try {
      // The profile is saved first, so a failed workspace save never loses it and the next open resumes at the workspace step.
      if (!saved) {
        const stored = await supabase!.rpc('save_coach_profile', { p_gender: profile.value.gender, p_expertise: profile.value.expertise, p_phone: profile.value.phone, p_class_name: v.className.trim() || null, p_lat: coords.current?.lat ?? null, p_lng: coords.current?.lng ?? null });
        // The profile function ships with its database candidate; until it is applied the workspace still opens.
        if (stored.error && !MISSING_FN.has(String((stored.error as { code?: string }).code))) { setError(safeAuthFailure('ACADEMY_FAILURE', 'Your profile could not be saved. Your entries are still here; try again.')); return; }
      }
      const made = await supabase!.rpc('create_academy', { academy_name: v.academy.trim(), owner_name: profile.value.name });
      if (made.error) throw made.error;
      const academyId = (made.data as { id?: string } | null)?.id, id = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto?.randomUUID?.();
      if (academyId && id && v.batchName.trim()) { try { await saveBatch(academyId, { id, name: v.batchName.trim(), room: '', fee: '' }); } catch { /* the first batch can be added later; setup is done */ } }
      feedback.show({ kind: 'success', title: 'Academy created', message: 'Your profile was saved. Loading your classes…', source: 'academy-created' });
      auth.refreshAcademy();
    } catch { setError(safeAuthFailure('ACADEMY_FAILURE', 'Your academy could not be saved. Your entries are still here; try again.')); }
    finally { setBusy(false); }
  }
  // Back returns to sign-in (the previous screen) by signing out; Sign out itself lives only in the menu (founder, 17 Dec).
  return <Page compact onBack={() => { void auth.logout({ keepDrafts: true }); }}><Text accessibilityRole="header" style={s.title}>Your academy, your way.</Text>
    <Text style={s.body}>A few quick answers about you and your classes. You can add students next.</Text>
    <View style={s.card}><ProfileFields step={saved ? 'workspace' : 'profile'} v={v} set={set} errors={errors} location={location} onLocation={() => { void useLocation(); }} />
      <Text style={[s.hint, v.academy.trim().length > ACADEMY_NAME_MAX && { color: c.rose }]}>Academy name: {v.academy.trim().length} of {ACADEMY_NAME_MAX} characters.</Text>
      <FieldError message={error} />
      <Button title={busy ? 'Saving…' : 'Create my workspace'} onPress={() => { void save(); }} disabled={busy} />
    </View></Page>;
}

// Render priority matters: loading and password recovery precede the workspace.
// The database still enforces ownership; hiding a screen is not an access policy.
export function AuthGate({ render }: { render: (exitPreview?: () => void) => React.ReactNode }) {
  const auth = useAuth();
  const parent = auth.module === 'parent';
  const [preview, setPreview] = useState(false);
  const [retrying, setRetrying] = useState(false);
  // FB16 S4b-UI: a coach invite carried through sign-in is answered first, with or without an academy of one's own; the token is forgotten when answered or closed.
  const [invite, setInvite] = useState<string | null>(() => peekCoachInvite());
  const [, showAuthError] = useFeedbackMessage('error', 'Account needs attention');
  // M18 already shows inline on the sign-in screen; a second toast would repeat it.
  useEffect(() => { showAuthError(auth.error === SESSION_ENDED ? '' : auth.error); }, [auth.error, showAuthError]);
  // An academy owner never uses an assistant invite: do not leave its token in this tab for the next sign-in.
  useEffect(() => { if (auth.session && auth.academy) forgetInvite(); }, [auth.session, auth.academy]);
  if (preview && devPreviewEnabled) return <ErrorBoundary>{render(() => setPreview(false))}</ErrorBoundary>;
  if (auth.loading || auth.academyLoading) return <Page><ActivityIndicator accessibilityLabel="Loading your classes" color={c.sky} size="large" /><Text style={[s.body,parent&&s.parentText]}>Opening your classes…</Text></Page>;
  if (auth.recovery && auth.session) return <AuthForm forceRecovery onPreview={() => {}} />;
  if (!auth.session) return <AuthForm onPreview={() => setPreview(true)} />;
  // Back returns to sign-in by signing out; there is no Sign out button here (founder: only in the menu).
  if (auth.error) return <Page compact onBack={() => { void auth.logout({ keepDrafts: true }); }}><NoConnect error={auth.error} retrying={retrying} onRetry={() => { setRetrying(true); Promise.resolve(auth.reload()).finally(() => setRetrying(false)); }} /></Page>;
  if (auth.module === 'coach' && invite) return <Page><CoachInviteScreen key={invite} token={invite} onDone={() => { forgetCoachInvite(); setInvite(null); auth.refreshAcademy(); }} onClose={() => { forgetCoachInvite(); setInvite(null); }} /></Page>;
  if (auth.module === 'coach' && !auth.academy) return <AssistantGate key={auth.session.user.id} fallback={<AcademySetup />} />;
  return <ErrorBoundary>{render()}</ErrorBoundary>;
}

const s = StyleSheet.create({
  parentSafe:{backgroundColor:c.background},parentText:{},parentCard:{backgroundColor:c.surface,borderColor:c.border},parentButton:{backgroundColor:c.white},parentButtonText:{color:c.black},parentSoft:{backgroundColor:c.raised},
  safe:{flex:1,backgroundColor:c.background},fill:{flex:1},page:{width:'100%',alignSelf:'center',padding:16,gap:12,flexGrow:1,justifyContent:'center'},
  header:{alignItems:'center',justifyContent:'center',marginTop:4},brand:{alignItems:'center',gap:8},brandName:{color:c.white,fontSize:30,lineHeight:34,fontWeight:'800',letterSpacing:-0.8},
  back:{position:'absolute',left:0,top:0,width:44,height:44,borderRadius:14,backgroundColor:c.raised,alignItems:'center',justifyContent:'center'},
  brandRow:{flexDirection:'row',justifyContent:'center',gap:10},brandNameSmall:{fontSize:26,lineHeight:30},labelRow:{flexDirection:'row',justifyContent:'space-between',alignItems:'baseline',gap:8},
  greet:{alignItems:'center',gap:4,minHeight:30},
  title:{color:c.white,fontSize:22,lineHeight:27,fontWeight:'700',letterSpacing:-0.4,textAlign:'center'},body:{color:c.muted,fontSize:13,lineHeight:18.2,textAlign:'center'},
  card:{backgroundColor:c.surface,padding:14,borderRadius:18,borderWidth:1,borderColor:c.border,gap:10},field:{gap:6},label:{color:c.muted,fontSize:12,fontWeight:prototypeWeight(750)},
  inputWrap:{flexDirection:'row',alignItems:'center',borderWidth:1.5,borderColor:'#5b86ad',borderRadius:12,backgroundColor:'#233b54',minHeight:46},inputFocus:{borderColor:c.sky,backgroundColor:'#2a4866'},inputBad:{borderColor:'#FFD23F'},
  input:{flex:1,paddingVertical:10,paddingHorizontal:12,minHeight:44,fontSize:13,color:c.white},inputWithEye:{paddingRight:44},eye:{position:'absolute',right:4,top:0,bottom:0,width:40,alignItems:'center',justifyContent:'center'},
  fieldError:{color:'#B3001B',backgroundColor:'#FFE066',paddingVertical:6,paddingHorizontal:10,borderRadius:8,fontSize:12.5,lineHeight:17,fontWeight:'700'},
  forgot:{alignSelf:'flex-end',paddingVertical:2,minHeight:24,justifyContent:'center'},forgotText:{color:c.sky,fontSize:12,fontWeight:'700'},
  row:{flexDirection:'row',gap:10},flex:{flex:1},
  or:{flexDirection:'row',alignItems:'center',gap:10},orLine:{flex:1,height:1,backgroundColor:c.border},orText:{color:c.dim,fontSize:11.5},
  button:{minHeight:46,paddingVertical:12,paddingHorizontal:14,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:c.white},
  buttonLabel:{color:c.black,fontWeight:'800',fontSize:13.5},soft:{backgroundColor:c.raised},softLabel:{color:c.white},hint:{color:c.muted,fontSize:11.5,lineHeight:16},preview:{gap:10,paddingTop:6},
  error:{color:c.rose,backgroundColor:c.raised,padding:12,borderRadius:14,lineHeight:19},notice:{color:c.sky,backgroundColor:c.raised,padding:12,borderRadius:14,lineHeight:19},
});
