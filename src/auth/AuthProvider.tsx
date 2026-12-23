import { clearPendingLocation } from '../onboarding/location';
import { loadStaffAcademy } from './membership';
import { loadMySpaces, spaceToAcademy, type Space } from '../spaces/spaces';
import { retryAfterShortFirstTry } from './retry';
import { showsReference } from './flows';
import { rotateDraftSlot } from './draftLock';
import { ATTENDANCE_DRAFT_KEY, parseAttendanceDraft } from '../classes/drafts';
import { OBSERVATION_DRAFT_KEY, parseDeviceObservation } from '../observations/drafts';
import { onboardingDrafts } from '../onboarding/draftsDevice';
import { SUBJECT_KEY } from '../onboarding/homeGate';
import { forgetKeptWeek } from '../v6/week/kept';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './client';
import { linkFailureMessage, parseAuthLink } from './rules';
import { onSessionRejected } from './sessionSignals';
import { clearFeedbackJourney } from '../parent/feedbackJourney';
import { diagnostics } from '../diagnostics';
import { observationDrafts } from '../observations/localDrafts';
import { attendanceDrafts } from '../classes/localDrafts';
import { removeNames, removeUnsentWork } from '../v6/outbox/signOut';
import { seen } from '../v6/shell/seen';
import { useFeedback } from '../ui/ActionFeedback';
import { deviceStorage } from '../deviceStorage';

// M18 and M13: exact wording from the approved Login contracts (docs/product/login-session-stability).
// ONB-R18 (founder, 21 Dec 2026): one plain sentence, whether or not drafts were kept.
export const SIGNED_OUT_MESSAGE = "You've signed out.";
export const SESSION_ENDED = 'Your session ended. Please sign in again.';
// M16: a confirmation link that could not sign this device in. Never claims the email is unverified.
export const LINK_NOT_SIGNED_IN = 'We could not sign you in from this link. Try signing in. If your email is not confirmed yet, request a new link.';
export const LINK_UNUSABLE = 'This link could not be used. Request a new one from this device, then open the newest email here.';
// Which account is in the middle of a password reset. Kept on this device (this tab on web) so a
// reload or app restart cannot open the workspace before a new password is saved (RC-03).
const RECOVERY_KEY = 'parentplus.recovery.pending.v1';
export type Academy = { id: string; name: string; timezone: string; currency: string; role?: 'owner' | 'admin' | 'coach' };
type AuthState = {
  module: 'coach' | 'parent';
  session: Session | null; loading: boolean; academy: Academy | null;
  academyLoading: boolean; error: string; recovery: boolean;
  reload: () => void; logout: (options?: { keepDrafts?: boolean; everywhere?: boolean }) => Promise<string | null>; dismissError: () => void;
  finishRecovery: () => void; refreshAcademy: () => void;
  // FB16 S4a-UI: the spaces this account can open (own first; empty until known or when none) and a way to open another one.
  spaces: Space[]; selectSpace: (id: string) => void;
};
const Context = createContext<AuthState | null>(null);

export function safeAuthFailure(code: 'AUTH_FAILURE' | 'SESSION_FAILURE' | 'ACADEMY_FAILURE' | 'AUTH_CALLBACK_FAILURE', message: string) {
  if (!showsReference(message)) return message; // a plain wrong password never shows a support reference
  let reference = 'unavailable';
  try { reference = diagnostics.record(code).reference; } catch { /* Report failure must not mask recovery. */ }
  return `${message} Reference: ${reference}`;
}

// Single owner of authentication and academy state. See docs/engineering/architecture/ARCHITECTURE.md.
// Keep SDK lifecycle work here so screens cannot create competing auth subscriptions.
export function AuthProvider({ children, module = 'coach' }: React.PropsWithChildren<{ module?: 'coach' | 'parent' }>) {
  const { show, dismiss } = useFeedback();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [academy, setAcademy] = useState<Academy | null>(null);
  const [academyLoading, setAcademyLoading] = useState(false);
  const [spaces, setSpaces] = useState<Space[]>([]);
  // Tie academy readiness to the token that was actually checked. A refreshed/new
  // session must not briefly reveal a workspace validated for the previous token.
  const [checkedSession, setCheckedSession] = useState('');
  const [error, setError] = useState('');
  const [recovery, setRecovery] = useState(false);
  const [revision, setRevision] = useState(0);
  const draftCleanup = useRef<Promise<string | null>>(Promise.resolve(null));
  // True only while the coach themselves is signing out. Any other SIGNED_OUT
  // (service ended or revoked the session) must keep unsent drafts (C1.1a SS-04/05).
  const chosenSignOut = useRef(false);
  // Whose unsent work a sign-out removes: by the time the event arrives the session is gone.
  const lastUser = useRef<string | undefined>(undefined);
  // Cancel during a password reset ends the session but is not a request to delete drafts.
  const keepDraftsSignOut = useRef(false);
  // Set when the service (not the coach) ended the session, so a failing academy check
  // cannot replace the M18 message with a different error.
  const sessionEndedByService = useRef(false);
  const [recheck, setRecheck] = useState(0);
  const [recoveryChecked, setRecoveryChecked] = useState('');

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      // Do not await SDK calls inside this callback: the SDK holds its auth lock.
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') setRecovery(true);
      if (event === 'SIGNED_OUT' && !chosenSignOut.current) void removeNames().catch(() => undefined);
      if (event === 'SIGNED_OUT' || (next && lastUser.current && next.user.id !== lastUser.current)) seen.forget(); // what the last coach's screens read is not the next one's
      if (event === 'SIGNED_OUT') {
        if (Platform.OS === 'web') { try { clearFeedbackJourney(globalThis.sessionStorage); globalThis.sessionStorage.removeItem('parentplus.family-child.v1'); } catch { /* Account ownership is still checked before use. */ } }
        diagnostics.clear(); setAcademy(null); setSpaces([]); setRecovery(false); void deviceStorage.removeItem(RECOVERY_KEY).catch(() => undefined);
        void clearPendingLocation(deviceStorage); // FB16 UX: a shared phone keeps no coarse location of the previous person
        void forgetKeptWeek(); // however the session ended: a typed week's class names can hold children's names (P267)
        // Invalidate observation writers synchronously; queued removal runs once.
        // Explicit logout awaits this same job instead of racing a second clear.
        if (!chosenSignOut.current && !keepDraftsSignOut.current) { sessionEndedByService.current = true; setError(SESSION_ENDED); }
        draftCleanup.current = !chosenSignOut.current ? Promise.resolve(null) : Promise.all([attendanceDrafts.clear(), observationDrafts.clear(), removeUnsentWork(lastUser.current),
          // Nothing typed at set-up (name, gender, subjects, academy) stays for the next person on a shared phone (P280 finding 17).
          onboardingDrafts.clearAll(), deviceStorage.removeItem(SUBJECT_KEY)]).then(() => null).catch(() => {
          const message = safeAuthFailure('SESSION_FAILURE', 'You are signed out, but a draft saved on this device could not be cleared. On a shared device, clear this site’s data in the browser settings.');
          if (active) setError(message);
          return message;
        });
      }
      if (next) lastUser.current = next.user.id;
      setSession(next); setLoading(false);
    });
    void supabase.auth.getSession().then(({ data: value, error: failure }) => {
      if (!active) return;
      if (failure) setError(safeAuthFailure('SESSION_FAILURE', 'Your session could not be restored. Try again.'));
      else {
        // No sign-in is stored at all. Only this answer says so: without a connection the library's first event says "nobody" for a sign-in that merely could not be renewed, and that coach's work must stay.
        if (!value.session) { void removeNames().catch(() => undefined); void forgetKeptWeek(); } // ended while the app was closed
        setError(''); if (value.session) lastUser.current = value.session.user.id; setSession(value.session); }
      setLoading(false);
    }).catch(() => {
      if (active) { setError(safeAuthFailure('SESSION_FAILURE', 'Your device could not restore the session. Try again.')); setLoading(false); }
    });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [revision]);

  // QA-DEF-3801: a request refused with 401 means the session may have ended on the server. Check once with the server;
  // only when it is really gone, sign out on this device so the SIGNED_OUT handler shows M18 and the sign-in screen.
  // P28 review of #381: act only when this device had a session when the 401 arrived; a signed-out visitor is never shown M18.
  // One server check per burst of refusals; offline or unknown answers keep the session.
  const checkingRejection = useRef(false);
  const hadSession = useRef(false);
  hadSession.current = !!session;
  useEffect(() => onSessionRejected(() => {
    if (!supabase || checkingRejection.current || !hadSession.current) return;
    checkingRejection.current = true;
    void supabase.auth.getUser().then(async ({ data, error: failure }) => {
      const status = failure && typeof failure === 'object' && 'status' in failure ? Number((failure as { status?: unknown }).status) : 0;
      if (!data?.user && (status === 401 || status === 403 || (failure as { name?: string } | null)?.name === 'AuthSessionMissingError')) await supabase!.auth.signOut({ scope: 'local' });
    }).catch(() => { /* offline or unknown: keep the session; the screen keeps its own retry */ }).finally(() => { checkingRejection.current = false; });
  }), []);

  const [linkFailed, setLinkFailed] = useState<'' | 'recovery' | 'confirm'>('');
  const userId = session?.user.id;
  // A bad link must never replace a working signed-in screen (SS-10). Wait until the
  // stored session is known, then tell a signed-in coach with a message and keep them in.
  useEffect(() => {
    if (!linkFailed || loading) return;
    const text = linkFailureMessage(linkFailed, !!session) === 'M13' ? LINK_UNUSABLE : LINK_NOT_SIGNED_IN;
    setLinkFailed('');
    if (session) show({ kind: 'error', title: 'Link not used', message: text, source: 'auth-link' });
    else setError(safeAuthFailure('AUTH_CALLBACK_FAILURE', text));
  }, [linkFailed, loading, session, show]);

  // Restore an unfinished reset before any workspace screen can render, and keep it saved.
  useEffect(() => {
    if (!userId) { setRecoveryChecked(''); return; }
    let live = true;
    void (async () => {
      try { const saved = await deviceStorage.getItem(RECOVERY_KEY); if (saved === userId || saved === 'pending') setRecovery(true); } catch { /* No saved reset. */ }
      if (live) setRecoveryChecked(userId);
    })();
    return () => { live = false; };
  }, [userId]);
  useEffect(() => {
    if (recovery && userId) void deviceStorage.setItem(RECOVERY_KEY, userId).catch(() => undefined);
  }, [recovery, userId]);

  // Unsent drafts belong to one coach and stay locked to them for 7 days (S-46): another coach signing in parks them, never deletes them.
  useEffect(() => {
    if (!userId) return;
    setError(current => (current === SESSION_ENDED ? '' : current));
    void (async () => {
      try {
        sessionEndedByService.current = false;
        const now = Date.now();
        await rotateDraftSlot(deviceStorage, { key: ATTENDANCE_DRAFT_KEY, userId, now, parse: parseAttendanceDraft });
        await rotateDraftSlot(deviceStorage, { key: OBSERVATION_DRAFT_KEY, userId, now, parse: parseDeviceObservation });
      } catch { /* Ownership is still checked before any draft is shown. */ }
    })();
  }, [userId]);

  useEffect(() => {
    if (!supabase || !session) { setAcademy(null); setSpaces([]); setAcademyLoading(false); setCheckedSession(''); return; }
    let active = true;
    setAcademyLoading(true); setAcademy(null); setError('');
    void (async () => {
      try {
        const user = await supabase.auth.getUser();
        if (user.error || !user.data.user) throw new Error('Session validation failed');
        if (!user.data.user.email_confirmed_at) {
          if (active) setError('Please verify your email address before continuing.');
          return;
        }
        if (module === 'parent') return;
        const ownerId = user.data.user.id;
        // R6 C and G: a short first try, then one retry with the full budget (retry.ts). Refusals are never retried.
        const result = await retryAfterShortFirstTry(signal => { const query = supabase!.from('academies').select('id,name,timezone,currency').eq('owner_id', ownerId); return (signal ? query.abortSignal(signal) : query).maybeSingle(); });
        if (result.error) throw result.error;
        // Owners load through their own row (scoped to owner_id); anyone else asks the database for the academy they were granted as Admin or Coach.
        const staff = result.data ? null : await loadStaffAcademy(supabase).catch(() => null); // a failed lookup shows the setup screen (creating one's own academy grants nothing); it never grants a staff role
        if (active) setAcademy(result.data ? { ...result.data, role: 'owner' } : staff);
        // FB16 S4a-UI: not awaited and fail-soft, so a missing or failing my_spaces never delays or breaks sign-in; the shell simply shows no switcher.
        void loadMySpaces(supabase).then(list => { if (active) setSpaces(list); }, () => { if (active) setSpaces([]); });
      } catch {
        if (active && !sessionEndedByService.current) setError(safeAuthFailure('ACADEMY_FAILURE', 'Your workspace could not be loaded. Check your connection and retry.'));
      } finally { if (active) { setCheckedSession(session.user.id); setAcademyLoading(false); } }
    })();
    return () => { active = false; };
  }, [session?.user.id, revision, recheck, module]);

  useEffect(() => {
    if (!supabase || Platform.OS === 'web') return;
    // Mobile background timers are unreliable; refresh only while the app is active.
    const sync = () => { if (AppState.currentState === 'active') supabase!.auth.startAutoRefresh(); else supabase!.auth.stopAutoRefresh(); };
    sync();
    const subscription = AppState.addEventListener('change', sync);
    return () => { subscription.remove(); supabase!.auth.stopAutoRefresh(); };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    let lastCode = '';
    const handle = async (url: string) => {
      let recoveryLink = false;
      try {
        const parsed = parseAuthLink(url, Platform.OS === 'web' ? globalThis.location.origin : undefined);
        if (!parsed) return;
        recoveryLink = parsed.recovery;
        const incoming=new URL(url);
        // The public recovery address is also a useful "Forgot password"
        // entry point. An address without an email code is never a session.
        if(Platform.OS==='web'&&parsed.recovery&&!parsed.code&&!parsed.error&&!incoming.hash
          &&[...incoming.searchParams.keys()].every(key=>key==='module'))return;
        if (Platform.OS === 'web') globalThis.history.replaceState({}, '', module === 'parent' ? '/parent' : '/');
        if (parsed.error || !parsed.code) throw new Error('Invalid email link');
        // Android may deliver the same initial link again as a live URL event.
        // Exchange a given one-time code once per mounted provider.
        if (parsed.code === lastCode) return;
        lastCode = parsed.code;
        // Sensitive callback parameters have been removed before any exchange.
        // Capture the exact PKCE flow before removing URL parameters. Without
        // it the SDK can use a newer email's fallback proof and burn this code.
        // Mark the reset as pending before the session exists, so a kill or restart cannot reach the workspace.
        if (parsed.recovery) await deviceStorage.setItem(RECOVERY_KEY, 'pending').catch(() => undefined);
        const result = await supabase!.auth.exchangeCodeForSession(parsed.code,parsed.flowId?{flowId:parsed.flowId}:undefined);
        if (result.error) { await deviceStorage.removeItem(RECOVERY_KEY).catch(() => undefined); throw result.error; }
        // A new session arrived by link: check the account and academy again.
        if (active) { setRecovery(parsed.recovery); setError(''); setRecheck(value => value + 1); }
      } catch {
        if (!active) return;
        setLinkFailed(recoveryLink ? 'recovery' : 'confirm'); // Reported once the stored session has been restored (see effect below).
      }
    };
    if (Platform.OS === 'web') void handle(globalThis.location.href);
    else {
      void Linking.getInitialURL().then(url => { if (url && active) void handle(url); });
    }
    const subscription = Linking.addEventListener('url', event => { void handle(event.url); });
    return () => { active = false; subscription.remove(); };
  }, []);

  const logout = useCallback(async (options?: { keepDrafts?: boolean; everywhere?: boolean }) => {
    if (!supabase) return null;
    dismiss();
    try {
      // End this device session. Account deletion and other-device logout are separate.
      if (options?.keepDrafts) keepDraftsSignOut.current = true; else chosenSignOut.current = true;
      const result = await supabase.auth.signOut({ scope: options?.everywhere ? 'global' : 'local' });
      if (result.error) throw result.error;
      setSession(null); setAcademy(null); setError(''); setRecovery(false); diagnostics.clear();
      const cleanupError = await draftCleanup.current;
      if (cleanupError) { setError(cleanupError); return cleanupError; }
      await diagnostics.flush();
      show({ kind: 'success', title: 'Signed out', message: SIGNED_OUT_MESSAGE, source: 'auth-sign-out' });
      return null;
    } catch { return safeAuthFailure('AUTH_FAILURE', 'Sign-out could not complete. Please retry.'); }
    finally { chosenSignOut.current = false; keepDraftsSignOut.current = false; }
  }, [show, dismiss]);

  return <Context.Provider value={{ module, session, loading, academy,
    academyLoading: academyLoading || (!!session && (checkedSession !== session.user.id || recoveryChecked !== session.user.id)), error, recovery,
    reload: () => { setLoading(true); setRevision(x => x + 1); }, logout,
    dismissError: () => setError(''), finishRecovery: () => { setRecovery(false); void deviceStorage.removeItem(RECOVERY_KEY).catch(() => undefined); }, refreshAcademy: () => setRevision(x => x + 1),
    spaces, selectSpace: id => { const sp = spaces.find(x => x.id === id); if (sp) setAcademy(spaceToAcademy(sp)); } }}>{children}</Context.Provider>;
}

export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error('Auth provider missing');
  return value;
}
