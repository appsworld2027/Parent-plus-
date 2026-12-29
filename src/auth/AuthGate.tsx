import { WorkspaceSwitcher } from '../ui/WorkspaceSwitcher';
import { forgetInvite, invitedAsAssistant } from '../staff/inviteLink';
import { forgetCoachInvite, peekCoachInvite } from '../spaces/inviteCapture';
import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';
import { EyeIcon } from './EyeIcon';
import { ShellHeader } from '../ui/ShellHeader';
import { FieldError, fieldA11y } from '../ui/FieldError';
import { SupportLink } from '../ui/SupportLink';
import { usePasswordReveal, type BlurLike } from './passwordReveal';
import { isAuthFailure, greeting, fieldErrors, missingSteps, helpLine, isReady, type FieldErrors } from './signinCopy';
import { readVisit, markVisited, type Visit } from './visit';
import { SafeAreaView } from 'react-native-safe-area-context';
import { appConfig, devPreviewEnabled } from '../config';
import { ErrorBoundary } from '../ErrorBoundary';
import { useAuth, safeAuthFailure, SESSION_ENDED, LINK_UNUSABLE } from './AuthProvider';
import { deviceStorage } from '../deviceStorage';
import { AccountForm } from './AccountForm';
import { PasswordForm } from './PasswordForm';
import { shipped } from '../library';
import { Welcome } from '../onboarding/Welcome';
import { coachV6 } from '../ui/v6/flag';
import { Opening } from '../v6/more/Opening';
import { askLocationOnce, noteSetupFinished, wipeForFinishedUser, locationAnswered, LOCATION_LINE } from '../onboarding/location';

// M07, exact wording from the approved Login contracts.
// M17 and the 60-second wait between confirmation emails. The wait is kept on this device so a reload cannot skip it.
const RESEND_KEY = 'parentplus.resend.until.v1';
const codeOf = (e: unknown) => (typeof e === 'object' && e !== null && 'code' in e ? String((e as { code?: unknown }).code) : '');
function authText(code: unknown) { return describeSignInFailure(code).message; }
import { authRedirect, supabase } from './client';
import { retryOnceIfTransient } from './retry';
import { AuthMode, MIN_PASSWORD_CHARS, V6_MIN_PASSWORD_CHARS, PASSWORD_HINT, PASSWORD_WEAK, validateAuth } from './rules';
import { splitReference, createAccountWithNext, CHECK_EMAIL_WHY, SIGNED_IN_WHY, describeSignInFailure, recoverOutcome, resendState, restoreResendUntil, resendConfirmation, RESEND_WAIT_MS, AUTH_COPY, verifyRecoveryCode, recoveryResendWaitMs } from './flows';
import { isGoogleAuthOn, isGoogleSimulated, isPractice, simulateGoogleSignIn, startGoogleSignIn } from './googleAuth';
import { openExternal } from './googleOpen';
import { NoConnect } from '../ui/NoConnect';
import { Reconnect } from '../v6/extra/Reconnect'; // not a part of its own: who meets it has no connection to fetch it with
import { ResendButton } from '../v6/extra/ResendButton';
import { CoachArriving } from '../start/Arriving';
import { later } from '../start/Later';
import { INSIDE, SET_UP } from '../start/parts';
import { useComesBack } from './comesBack';
import { ActionFeedback, useFeedback, useFeedbackMessage } from '../ui/ActionFeedback';

// What stands between the sign-in and the app is fetched while the coach signs in (QA-DEF-1101).
const Arriving = ({ retry }: { retry?: () => void }) => <CoachArriving academy={useAuth().academy} retry={retry} />;
const AssistantGate = later(SET_UP, m => m.AssistantGate, Arriving), AccessEnded = later(SET_UP, m => m.AccessEnded, Arriving), CoachInviteScreen = later(SET_UP, m => m.CoachInviteScreen, Arriving);
const RemovalWatch = later(INSIDE, m => m.RemovalWatch, Arriving), SetupWizard = later(SET_UP, m => m.SetupWizard, Arriving), HomeGateMount = later(INSIDE, m => m.HomeGateMount, Arriving);
function Button({ title, onPress, disabled = false, soft = false, pressed, notReady = false, hint, flex = false }: { title: string; onPress: () => void; disabled?: boolean; soft?: boolean; pressed?: boolean; notReady?: boolean; hint?: string; flex?: boolean }) {
  const parent = useAuth().module === 'parent';
  // notReady only dims the button: it still answers a tap with help on what is missing (founder, 16 Dec). Not exposed as disabled, so it stays reachable.
  return <Pressable accessibilityRole="button" accessibilityHint={notReady ? hint : undefined} accessibilityState={pressed === undefined ? { disabled } : { disabled, checked: pressed }} disabled={disabled} onPress={onPress}
    style={[s.button, flex && s.flex, soft && s.soft, parent && (soft ? s.parentSoft : s.parentButton), (disabled || notReady) && { opacity: disabled ? 0.55 : 0.5 }]}>
    <Text style={[s.buttonLabel, soft && s.softLabel, parent && (soft ? s.parentText : s.parentButtonText)]}>{title}</Text>
  </Pressable>;
}
// QA-DEF-1907/2206: Enter in a field presses the screen's primary action (v4).
// Password fields carry their own eye icon (Show/Hide password) inside the field; the screen hides the text again after 5 seconds.
function Field({ label, value, onChange, password = false, email = false, reveal = false, onToggleReveal, onEyePressIn, onFieldBlur, hint, onSubmit, max, error, announce = false, below, labelHint }: { label: string; value: string; onChange: (value: string) => void; password?: boolean; email?: boolean; reveal?: boolean; onToggleReveal?: () => void; onEyePressIn?: () => void; onFieldBlur?: (e?: BlurLike) => void; hint?: 'current-password' | 'new-password'; onSubmit?: () => void; max?: number; error?: string; announce?: boolean; below?: React.ReactNode; labelHint?: string }) {
  const parent = useAuth().module === 'parent';
  const [focus, setFocus] = useState(false);
  return <View testID={`field-${label}`} style={s.field}><View style={s.labelRow}><Text style={[s.label,parent&&s.parentText]}>{label}</Text>{!!labelHint && <Text style={[s.hint,parent&&s.parentText]}>{labelHint}</Text>}</View>
    <View style={[s.inputWrap, focus && s.inputFocus, !!error && s.inputBad]}>
      <TextInput accessibilityLabel={label} {...fieldA11y(`err-${label}`, error)} value={value} onChangeText={onChange} onFocus={() => setFocus(true)} onBlur={(e: unknown) => { setFocus(false); onFieldBlur?.(e as BlurLike); }} onSubmitEditing={onSubmit ? () => onSubmit() : undefined} returnKeyType={onSubmit ? 'go' : undefined}
        secureTextEntry={password && !reveal} autoComplete={password ? hint : email ? 'email' : undefined} autoCapitalize={password || email ? 'none' : 'words'} autoCorrect={false}
        keyboardType={email ? 'email-address' : 'default'} style={[s.input, password && s.inputWithEye]} maxLength={max ?? (password ? 1024 : email ? 320 : 100)} />
      {password && !!onToggleReveal && <Pressable accessibilityRole="button" accessibilityLabel={reveal ? 'Hide password' : 'Show password'} accessibilityState={{ checked: reveal }} onPressIn={onEyePressIn} onPress={onToggleReveal} hitSlop={6} style={s.eye}>
        <EyeIcon off={reveal} size={20} color={c.muted} />
      </Pressable>}
    </View>
    <FieldError id={`err-${label}`} message={error} announce={announce} />{below}
  </View>;
}
function Page({ children, signup = false, disabled = false, onBack, compact = false, noSwitcher = false, tagline = false, screen = 'Sign in' }: React.PropsWithChildren<{ signup?: boolean; disabled?: boolean; onBack?: () => void; compact?: boolean; noSwitcher?: boolean; tagline?: boolean; screen?: string }>) {
  const parent = useAuth().module === 'parent';
  return <SafeAreaView style={[s.safe,parent&&s.parentSafe]}>{!noSwitcher && <WorkspaceSwitcher current={parent?'parent':'coach'} signup={signup} disabled={disabled} />}<ActionFeedback /><KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.page}>
      <View style={s.header}>
        <ShellHeader onBack={onBack} tagline={tagline && !parent} name={parent ? 'Parent Plus' : 'Coach Plus'} size={compact ? 36 : 44} parent={parent} />
      </View>{children}<SupportLink screen={screen} parent={parent} />
    </ScrollView></KeyboardAvoidingView></SafeAreaView>;
}

// Form state is intentionally local: handled request errors retain usable inputs,
// but unsaved values are not durable across app termination. Never log form contents.
// P245: savedMode/onMode live in AuthGate, which survives the loading flash that re-mounts this form after a failed request.
function AuthForm({ onPreview, forceRecovery = false, savedMode = null, onMode = () => {}, onWelcome }: { onWelcome?: () => void; onPreview: () => void; forceRecovery?: boolean; savedMode?: AuthMode | null; onMode?: (m: AuthMode | null) => void }) {
  const auth = useAuth();
  const parent = auth.module === 'parent';
  const feedback = useFeedback();
  const [selected, setSelected] = useState<AuthMode>(() => {
    if (savedMode) return savedMode;
    if(Platform.OS==='web'){
      if(/\/signup\/?$/.test(globalThis.location?.pathname??''))return 'signup';
      if(globalThis.location?.pathname==='/auth/recovery')return 'recover';
    }
    return 'login';
  });
  const mode = forceRecovery ? 'updatePassword' : selected;
  const look6 = coachV6() && !parent; // V6 never asks for the phone's location at sign-up
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const { reveal, toggle: toggleReveal, hide: hideReveal, onEyePressIn, onFieldBlur } = usePasswordReveal();
  const [fe, setFe] = useState<FieldErrors>({});
  const [help, setHelp] = useState('');
  const [visit, setVisit] = useState<Visit | null>(null);
  useEffect(() => { let live = true; void readVisit().then(v => { if (live) setVisit(v); }); return () => { live = false; }; }, []);
  // ONB-R02: passwords hide after 5 s, on blur and in the background (usePasswordReveal). Whether this device ever answered the location question (ONB-R05):
  const [asked, setAsked] = useState(true);
  const refreshAsked = () => { void locationAnswered(deviceStorage).then(v => setAsked(v)).catch(() => setAsked(true)); };
  useEffect(refreshAsked, []);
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
  // P245: a form error is ONE inline message under the form, never also a popup (QA Q18).
  const [failure, setFailure] = useState('');
  function choose(next: AuthMode) { onMode(next === 'login' ? null : next); setSelected(next); setRecoverSent(false); setCodeOpen(false); setCode(''); setSent(false); setNeedsConfirm(false); hideReveal(); setPassword(''); setConfirm(''); setMessage(''); setFailure(''); setFe({}); setHelp(''); }
  async function submit() {
    if (busy || inFlight.current) return;
    setMessage(''); setFailure(''); setFe({}); setHelp('');
    const min = look6 ? V6_MIN_PASSWORD_CHARS : MIN_PASSWORD_CHARS;
    const invalid = validateAuth(mode, email, password, confirm, min);
    if (invalid) { setFe(fieldErrors(mode, email, password, confirm, min)); if (mode === 'updatePassword') setHelp(helpLine(missingSteps(mode, email, password, confirm, min))); return; }
    if (!supabase) { setFailure(shipped('auth.not-available')); return; }
    inFlight.current = true; setBusy(true); feedback.dismiss();
    // FB16 UX: the browser's own location prompt appears at Create account and Sign in (never a button, never blocks; once per device).
    if (!look6 && (mode === 'login' || mode === 'signup')) void askLocationOnce(deviceStorage).catch(() => undefined).finally(refreshAsked);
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
        if (!look6) feedback.show({ kind: 'success', title: 'Signed in', message: shipped('auth.account-connected'), source: 'auth-sign-in' });
      } else if (mode === 'signup') {
        const made = await createAccountWithNext(supabase as never, { email, password, confirm, redirectTo: authRedirect(false, auth.module) });
        if (!made.ok) { const text = safeAuthFailure('AUTH_FAILURE', made.message); if (made.message === PASSWORD_WEAK) setFe({ password: text }); else setFailure(text); return; }
        void markVisited(); onMode(null); setPassword(''); setConfirm(''); hideReveal();
        // ONB-R04: the service said which way it goes. A session means no confirmation is needed: no "Check your email", the setup comes next, and we say why.
        if (made.next === 'signed-in') { if (!look6) feedback.show({ kind: 'info', title: 'Account created', message: SIGNED_IN_WHY, source: 'auth-sign-up' }); }
        else { setSent(true); startWait(); }
      } else if (mode === 'recover') {
        if (Date.now() < recoverUntil.current) { setFailure(AUTH_COPY.RATE); return; }
        const result = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: authRedirect(true,auth.module) });
        // QA-DEF-1909: an account-shaped refusal reads exactly like success (M12); only a rate limit or network failure differs.
        const outcome = recoverOutcome(result.error);
        if (outcome.ok) { setMessage(outcome.message); setRecoverSent(true); recoverUntil.current = Date.now() + recoveryResendWaitMs(appConfig.environment); } else setFailure(safeAuthFailure('AUTH_FAILURE', outcome.message));
      } else {
        // For the account of the link only, with the link's own key (QA-DEF-14970). Every other session ends; best effort.
        const who = auth.resetOf?.email ?? '', { othersEnded, otherAccount, signedOut } = await auth.saveNewPassword(password);
        if (signedOut) onMode('login'); // Welcome says nothing; the sign-in form tells that it was saved, and the coach needs it next (QA-DEF-15035)
        setPassword(''); setConfirm('');
        feedback.show({ kind: 'success', title: 'Password updated', message: otherAccount && who ? shipped('auth.password-saved-other', { email: who }) : shipped(othersEnded ? 'auth.password-saved-everywhere' : 'auth.password-saved'), source: 'auth-password' });
        auth.finishRecovery();
      }
    } catch (error) {
      const code = typeof error === 'object' && error !== null && 'code' in error ? error.code : '';
      if (code === 'email_not_confirmed') setNeedsConfirm(true);
      // The whole error, so a 429 with no code still shows RATE (QA-DEF-2802); recovery adds the support path (QA-DEF-3804).
      const ended = mode === 'updatePassword' && typeof error === 'object' && error !== null && 'status' in error && (error.status === 401 || error.status === 403); // the link's key is no longer accepted
      const text = safeAuthFailure('AUTH_FAILURE', mode === 'recover' ? recoverOutcome(error).message : ended ? LINK_UNUSABLE : authText(error)); // recovery never shows RATE (C9)
      // The message goes under the field that needs fixing: an unconfirmed email under Email, a refused sign-in under Password.
      if (code === 'email_not_confirmed') setFe({ email: text }); else if (code === 'invalid_credentials') setFe({ password: text }); else if (code === 'weak_password' || code === 'same_password') setFe({ password: text }); else setFailure(text);
    } finally { inFlight.current = false; setBusy(false); }
  }
  async function google() {
    if (busy || inFlight.current) return;
    setMessage(''); setFailure(''); setFe({});
    if (!supabase) { setFailure(shipped('auth.not-available')); return; }
    inFlight.current = true; setBusy(true); feedback.dismiss();
    try {
      if (!isGoogleAuthOn()) {
        const made = await simulateGoogleSignIn(supabase as never);
        if (!made.ok) { setFailure(safeAuthFailure('AUTH_FAILURE', made.message)); return; }
        void markVisited(); onMode(null); setPassword(''); setConfirm(''); hideReveal();
        feedback.show({ kind: 'info', title: '', message: shipped('auth.google-practice'), source: 'auth-google-practice', autoDismissMs: 8000 }); return;
      }
      const r = await startGoogleSignIn(supabase as never, { redirectTo: authRedirect(false, auth.module), open: openExternal });
      if (!r.ok) setFailure(safeAuthFailure('AUTH_FAILURE', r.message));
    } finally { inFlight.current = false; setBusy(false); }
  }
  async function verifyCode() {
    if (busy || inFlight.current) return;
    setMessage(''); setFailure(''); setFe({});
    if (!supabase) { setFailure(shipped('auth.not-available')); return; }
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
    if (!supabase) { setFailure(shipped('auth.not-available')); return; }
    inFlight.current = true; setBusy(true); feedback.dismiss();
    try {
      const r = await resendConfirmation(supabase as never, { email, until, now: Date.now(), redirectTo: authRedirect(false, auth.module) });
      if (r.ok) { setMessage(r.message); startWait(); }
      else if (r.message) setFailure(safeAuthFailure('AUTH_FAILURE', r.message));
    // resendConfirmation never throws: a send limit gets the same neutral M17 (SI-10), other failures get their mapped message.
    } finally { inFlight.current = false; setBusy(false); }
  }
  const resendButton = <Button title={resendState(until, now).label} onPress={() => { void resend(); }} soft disabled={busy || wait > 0} />;
  // After sign-up the same panel shows for a new and an existing email, so it never reveals who has an account.
  if (look6 && sent && mode === 'signup') return <PasswordForm page="check-email" failure={failure} message={message} busy={busy} resend={{ title: resendState(until, now).label, disabled: busy || wait > 0 }} onResend={() => { void resend(); }} onBack={() => choose('login')} />;
  if (sent && mode === 'signup') return <Page signup compact screen="Check your email">
    <Text accessibilityRole="header" style={[s.title,parent&&s.parentText]}>Check your email</Text>
    <Text role="status" accessibilityLiveRegion="polite" style={s.notice}>{AUTH_COPY.M7}</Text>
    <Text style={[s.body,parent&&s.parentText]}>{CHECK_EMAIL_WHY}</Text>
    {!!message && <Text role="status" style={s.notice}>{message}</Text>}
    {!!failure && <FieldError id="err-failure" message={failure} />}
    {resendButton}
    <Button title="Back to sign in" onPress={() => choose('login')} soft />
  </Page>;
  const text = greeting(mode, visit ?? 'first', parent);
  const edit = (key: keyof FieldErrors, set: (v: string) => void) => (value: string) => { set(value); if (fe[key]) setFe(prev => ({ ...prev, [key]: undefined })); if (help) setHelp(''); if (key === 'email') setNeedsConfirm(false); };
  const ready = isReady(mode, email, password, confirm);
  const firstBad = (['email', 'password', 'confirm'] as const).find(k => fe[k]);
  const primaryTitle = busy ? 'Please wait…' : mode === 'login' ? 'Sign in' : mode === 'signup' ? 'Create account' : mode === 'recover' ? 'Send recovery email' : 'Save new password';
  const primary = <Button flex title={primaryTitle} onPress={() => { void submit(); }} disabled={busy} notReady={mode !== 'login' && !ready} hint="Not ready yet. Tap to see what is missing." />;
  const googleOn = (mode === 'login' || mode === 'signup') && isGoogleAuthOn(), practice = look6 && mode === 'signup' && !googleOn && isGoogleSimulated() && !peekCoachInvite() && !invitedAsAssistant(); // nobody can sign in to a practice account again, so Sign in does not offer it, and an invitation is not spent on one
  if (look6 && (mode === 'login' || mode === 'signup')) return <AccountForm mode={mode} email={email} password={password} confirm={confirm} onEmail={edit('email', setEmail)} onPassword={edit('password', setPassword)} onConfirm={edit('confirm', setConfirm)}
    errors={fe} failure={failure || auth.error || ''} message={message} busy={busy} google={googleOn || practice} googleTag={practice} reveal={reveal} onReveal={toggleReveal} onRevealPressIn={onEyePressIn} onFieldBlur={onFieldBlur}
    onSubmit={() => { void submit(); }} onGoogle={() => { void google(); }} onSwitch={() => choose(mode === 'signup' ? 'login' : 'signup')} onForgot={() => { if (auth.error) auth.dismissError(); choose('recover'); }}
    onBack={onWelcome && (() => { if (auth.error) auth.dismissError(); choose('login'); onWelcome(); })} onNewLink={auth.error?.startsWith(LINK_UNUSABLE) ? () => { auth.dismissError(); choose('recover'); } : undefined} onParent={() => feedback.show({ kind: 'info', title: '', message: shipped('auth.parent-app'), source: 'auth-parent', autoDismissMs: 2300 })}
    extra={mode === 'login' && needsConfirm ? <ResendButton title={resendState(until, now).label} disabled={busy || wait > 0} onPress={() => { void resend(); }} /> : undefined} />;
  const cancelRecovery = () => { void (async () => { const failed = await auth.logout({ keepDrafts: true }); if (failed) setFailure(failed); })(); };
  if (look6 && mode === 'recover') return <PasswordForm page="recover" failure={failure || auth.error || ''} message={message} busy={busy} email={email} onEmail={edit('email', setEmail)} error={fe.email} onSend={() => { void submit(); }} onBack={() => choose('login')}
    canEnterCode={recoverSent} codeOpen={recoverSent && codeOpen} onOpenCode={() => setCodeOpen(true)} code={code} onCode={setCode} onVerify={() => { void verifyCode(); }} />;
  if (look6 && mode === 'updatePassword') return <PasswordForm page="new-password" account={auth.resetOf?.email} failure={failure || auth.error || ''} message={message} busy={busy} password={password} confirm={confirm} onPassword={edit('password', setPassword)} onConfirm={edit('confirm', setConfirm)} errors={fe} help={help} minimum={V6_MIN_PASSWORD_CHARS}
    reveal={reveal} onReveal={toggleReveal} onRevealPressIn={onEyePressIn} onFieldBlur={onFieldBlur} onSave={() => { void submit(); }} onCancel={cancelRecovery} />;
  return <Page signup disabled={busy || forceRecovery} compact={mode === 'signup'} tagline={mode === 'login'} screen={mode === 'login' ? 'Sign in' : mode === 'signup' ? 'Create account' : mode === 'recover' ? 'Reset password' : 'New password'}>
    {visit !== null || mode !== 'login'
      ? <View style={s.greet}><Text accessibilityRole="header" style={[s.title,parent&&s.parentText]}>{text.title}</Text>{!(mode === 'signup') && !!text.line && <Text style={[s.body,parent&&s.parentText]}>{text.line}</Text>}
        {mode === 'updatePassword' && !!auth.resetOf?.email && <Text style={[s.body,parent&&s.parentText]}>{shipped('auth.new-password-account', { email: auth.resetOf.email })}</Text>}</View>
      : <View style={s.greet} />}
    {mode === 'recover' && <Text style={[s.body,parent&&s.parentText]}>{AUTH_COPY.SUPPORT}</Text>}
    {!appConfig.configured && <Text style={s.notice}>Public project settings are missing. The interface is available, but sign-in is not connected.</Text>}
    {!!auth.error && <FieldError id="err-auth" message={auth.error} announce />}
    {!!auth.error && auth.error.startsWith(LINK_UNUSABLE) && mode !== 'recover' && <Button title="Request a new link" onPress={() => { auth.dismissError(); choose('recover'); }} soft />}
    <View style={[s.card,parent&&s.parentCard]}>
      {googleOn && <><Button title="Continue with Google" onPress={() => { void google(); }} soft disabled={busy} /><View style={s.or}><View style={s.orLine} /><Text style={s.orText}>or use email</Text><View style={s.orLine} /></View></>}
      {mode !== 'updatePassword' && <Field label="Email address" email value={email} error={fe.email} announce={firstBad === 'email'} onChange={edit('email', setEmail)} onSubmit={() => { void submit(); }} />}
      {mode !== 'recover' && <Field label={mode === 'updatePassword' ? 'New password' : 'Password'} password reveal={reveal} onToggleReveal={toggleReveal} onEyePressIn={onEyePressIn} onFieldBlur={onFieldBlur} hint={mode === 'login' ? 'current-password' : 'new-password'} value={password} error={fe.password} announce={firstBad === 'password'} onChange={edit('password', setPassword)} onSubmit={() => { void submit(); }}
        below={mode === 'login' ? <Pressable accessibilityRole="button" accessibilityLabel="Forgot password?" disabled={busy} onPress={() => choose('recover')} style={s.forgot}><Text style={s.forgotText}>Forgot password?</Text></Pressable>
          : <Text style={[s.hint,parent&&s.parentText]}>{PASSWORD_HINT}</Text>} />}
      {(mode === 'signup' || mode === 'updatePassword') && <Field label="Confirm password" password reveal={reveal} onToggleReveal={toggleReveal} onEyePressIn={onEyePressIn} onFieldBlur={onFieldBlur} hint="new-password" value={confirm} error={fe.confirm} announce={firstBad === 'confirm'} onChange={edit('confirm', setConfirm)} onSubmit={() => { void submit(); }} />}
      {!!failure && <FieldError id="err-failure" message={failure} announce />}
      {!!help && <Text role="status" style={[s.hint,parent&&s.parentText]}>{help}</Text>}
      {mode === 'login' && needsConfirm && resendButton}
      {(mode === 'login' || mode === 'signup') && !asked && <Text style={[s.hint,parent&&s.parentText]}>{LOCATION_LINE}</Text>}
      {mode === 'recover' && recoverSent && !codeOpen && <Button title="Enter the code from the email" onPress={() => setCodeOpen(true)} soft disabled={busy} />}
      {mode === 'recover' && recoverSent && codeOpen && <><Field label="Recovery code" value={code} onChange={setCode} onSubmit={() => { void verifyCode(); }} max={12} />
        <Button title="Verify code" onPress={() => { void verifyCode(); }} disabled={busy} /></>}
      {/* The fixed feedback area announces this result; retain inline context after dismissal. */}
      {!!message && <Text style={s.notice}>{message}</Text>}
      {mode === 'login' ? <View style={s.row}>{primary}<Button flex title="Create an account" onPress={() => choose('signup')} soft disabled={busy} /></View>
        : forceRecovery ? <View style={s.row}>{primary}<Button flex title="Cancel" onPress={cancelRecovery} soft disabled={busy} /></View>
        : <View style={s.row}><Button flex title="Back to sign in" onPress={() => choose('login')} soft disabled={busy} />{primary}</View>}
    </View>
    {devPreviewEnabled && !forceRecovery && <View style={s.preview}>
      <Text style={[s.hint,parent&&s.parentText]}>Developer preview only. No signed-in records are loaded.</Text>
      <Button title="Explore interface preview" onPress={onPreview} soft />
    </View>}
  </Page>;
}

// Render priority matters: password recovery and loading precede the workspace.
// The database still enforces ownership; hiding a screen is not an access policy.
export function AuthGate({ render }: { render: (exitPreview?: () => void) => React.ReactNode }) {
  const auth = useAuth();
  const parent = auth.module === 'parent';
  const [preview, setPreview] = useState(false);
  const [retrying, setRetrying] = useState(false);
  const [savedMode, setSavedMode] = useState<AuthMode | null>(null);
  // V6-SCR-01: a signed-out coach meets Welcome first. An address that asks for a form (sign-up, recovery), a link problem goes straight to the form. Back from the form returns to Welcome, which an invite link words differently.
  const [entered, setEntered] = useState(() => !coachV6() || (Platform.OS === 'web' && /^\/auth\/|\/signup\/?$/.test(globalThis.location?.pathname ?? '')));
  useEffect(() => { if (auth.session && coachV6()) setEntered(false); }, [auth.session]);
  // FB16 S4b-UI: a coach invite carried through sign-in is answered first, with or without an academy of one's own; the token is forgotten when answered or closed.
  const [invite, setInvite] = useState<string | null>(() => peekCoachInvite());
  // A session that ends (by sign-out or by the service) takes the invite out of memory too: the device's copy says whether one still waits.
  const signedIn = useRef(false);
  useEffect(() => { if (signedIn.current && !auth.session) setInvite(peekCoachInvite()); signedIn.current = !!auth.session; }, [auth.session]);
  // "Let's reconnect" opens by itself: only when what the workspace needs answers, and never for an ended session or an address that is not confirmed.
  useComesBack(!!auth.session && !!auth.error && !auth.loading && !auth.academyLoading && !parent && coachV6() && !isAuthFailure(auth.error), async () => {
    if (!supabase) return false; const me = await supabase.auth.getUser(); if (me.error || !me.data.user?.email_confirmed_at) return false;
    return !(await supabase.from('academies').select('id').eq('owner_id', me.data.user.id).limit(1)).error;
  }, auth.reload);
  // P245: auth.error is shown inline (sign-in form or reconnect screen); a popup too made it appear twice.
  // An academy owner never uses an assistant invite: do not leave its token in this tab for the next sign-in.
  useEffect(() => { if (auth.session && auth.academy) forgetInvite(); }, [auth.session, auth.academy]);
  useEffect(() => { const done = !!auth.session && !!auth.academy; noteSetupFinished(done); if (done) void wipeForFinishedUser(deviceStorage).catch(() => undefined); }, [auth.session, auth.academy]);
  if (preview && devPreviewEnabled) return <ErrorBoundary>{render(() => setPreview(false))}</ErrorBoundary>;
  // Before loading: a sign-in in another tab makes the workspace load again, and must not take away what was typed here.
  if (auth.recovery && auth.session) return <AuthForm key="reset" forceRecovery onPreview={() => {}} onMode={setSavedMode} />;
  if ((auth.loading || auth.academyLoading) && coachV6() && !parent) return <Opening />;
  if (auth.loading || auth.academyLoading) return <Page><ActivityIndicator accessibilityLabel="Loading your classes" color={c.sky} size="large" /><Text style={[s.body,parent&&s.parentText]}>Opening your classes…</Text></Page>;
  if (!auth.session && !entered && !parent && !savedMode && !auth.error && (!invite || coachV6())) return <Welcome invited={!!invite} onStart={() => { setSavedMode('signup'); setEntered(true); }} onSignIn={() => setEntered(true)} />;
  if (!auth.session) return <AuthForm onPreview={() => setPreview(true)} savedMode={savedMode} onMode={setSavedMode} onWelcome={() => { setSavedMode(null); setEntered(false); }} />;
  // Back returns to sign-in by signing out; there is no Sign out button here (founder: only in the menu).
  if (auth.error && coachV6() && !parent) return <Reconnect screen="Sign in" error={auth.error} authFailure={isAuthFailure(auth.error)} retrying={retrying} onBack={isPractice(auth.session) ? undefined : () => { void auth.logout({ keepDrafts: true }); }} onSignIn={() => { void auth.logout({ keepDrafts: true }); }} onRetry={() => { setRetrying(true); Promise.resolve(auth.reload()).finally(() => setRetrying(false)); }} />;
  if (auth.error) return <Page compact noSwitcher onBack={() => { void auth.logout({ keepDrafts: true }); }}><NoConnect error={auth.error} authFailure={isAuthFailure(auth.error)} onSignIn={() => { void auth.logout({ keepDrafts: true }); }} retrying={retrying} onRetry={() => { setRetrying(true); Promise.resolve(auth.reload()).finally(() => setRetrying(false)); }} /></Page>;
  // V6 draws the invitation full screen (V6-SCR-10 to 14): no sign-in frame around it.
  if (auth.module === 'coach' && invite && coachV6()) return <ErrorBoundary coach><CoachInviteScreen key={invite} token={invite} onDone={() => { forgetCoachInvite(); setInvite(null); auth.refreshAcademy(); }} onClose={() => { forgetCoachInvite(); setInvite(null); }} /></ErrorBoundary>;
  if (auth.module === 'coach' && invite) return <Page><CoachInviteScreen key={invite} token={invite} onDone={() => { forgetCoachInvite(); setInvite(null); auth.refreshAcademy(); }} onClose={() => { forgetCoachInvite(); setInvite(null); }} /></Page>;
  if (auth.module === 'coach' && !auth.academy && coachV6()) return <AssistantGate key={auth.session.user.id} fallback={<AccessEnded client={supabase as never} fallback={<SetupWizard />} />} />;
  if (auth.module === 'coach' && !auth.academy) return <AssistantGate key={auth.session.user.id} fallback={<SetupWizard />} />;
  // ONB W3b (R15): Home opens only after the Step 3 Launchpad gate (own class or student, or a batch from a linked academy).
  if (auth.module === 'coach' && coachV6() && auth.academy?.role === 'coach') return <ErrorBoundary coach><RemovalWatch academy={auth.academy.id} name={auth.academy.name} user={auth.session.user.id} client={supabase as never} reload={auth.reload}><HomeGateMount key={auth.session.user.id} render={render} /></RemovalWatch></ErrorBoundary>;
  if (auth.module === 'coach') return <ErrorBoundary coach><HomeGateMount key={auth.session.user.id} render={render} /></ErrorBoundary>;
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
  input:{flex:1,paddingVertical:10,paddingHorizontal:12,minHeight:44,fontSize:13,color:c.white},inputWithEye:{paddingRight:44},eye:{position:'absolute',right:2,top:0,bottom:0,width:44,alignItems:'center',justifyContent:'center'},
  detailsToggle:{alignSelf:'flex-start',minHeight:32,justifyContent:'center',paddingHorizontal:10},
  detailsText:{color:'#5B4A00',fontSize:12.5,lineHeight:17,fontWeight:'600',paddingHorizontal:10,textDecorationLine:'underline'},
  fieldError:{color:'#B3001B',backgroundColor:'#FFE066',paddingVertical:6,paddingHorizontal:10,borderRadius:8,fontSize:12.5,lineHeight:17,fontWeight:'700'},
  forgot:{alignSelf:'flex-end',paddingVertical:2,minHeight:24,justifyContent:'center'},forgotText:{color:c.sky,fontSize:12,fontWeight:'700'},
  row:{flexDirection:'row',gap:10},flex:{flex:1},
  or:{flexDirection:'row',alignItems:'center',gap:10},orLine:{flex:1,height:1,backgroundColor:c.border},orText:{color:c.dim,fontSize:11.5},
  button:{minHeight:46,paddingVertical:12,paddingHorizontal:14,borderRadius:14,alignItems:'center',justifyContent:'center',backgroundColor:c.white},
  buttonLabel:{color:c.black,fontWeight:'800',fontSize:13.5},soft:{backgroundColor:c.raised},softLabel:{color:c.white},hint:{color:c.muted,fontSize:11.5,lineHeight:16},preview:{gap:10,paddingTop:6},
  error:{color:c.rose,backgroundColor:c.raised,padding:12,borderRadius:14,lineHeight:19},notice:{color:c.sky,backgroundColor:c.raised,padding:12,borderRadius:14,lineHeight:19},
});
