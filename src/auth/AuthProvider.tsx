import { clearPendingLocation } from '../onboarding/location';
import { loadStaffAcademy } from './membership';
import { loadMySpaces, spaceToAcademy, type Space } from '../spaces/spaces';
import { retryAfterShortFirstTry } from './retry';
import { shipped } from '../library';
import { AUTH_COPY, showsReference } from './flows';
import { rotateDraftSlot } from './draftLock';
import { ATTENDANCE_DRAFT_KEY, parseAttendanceDraft } from '../classes/drafts';
import { OBSERVATION_DRAFT_KEY, parseDeviceObservation } from '../observations/drafts';
import { onboardingDrafts } from '../onboarding/draftsDevice';
import { SUBJECT_KEY } from '../onboarding/homeGate';
import { forgetKeptWeek } from '../v6/week/kept';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AppState, Linking, Platform } from 'react-native';
import type { Session } from '@supabase/supabase-js';
import { supabase, type SignedOut } from './client';
import { linkFailureMessage, parseAuthLink } from './rules';
import { endSessionsWithKey, sessionMark, setPasswordWithKey, signedInByPassword } from './linkKey';
import { onSessionRejected, onSignInChanged, reportSessionRejected } from './sessionSignals';
import { showing } from './shown';
import { RESET_DUE_KEY as RECOVERY_KEY } from './sessionPolicy';
import { reopen } from './reopen';
import { clearFeedbackJourney } from '../parent/feedbackJourney';
import { diagnostics } from '../diagnostics';
import { observationDrafts } from '../observations/localDrafts';
import { attendanceDrafts } from '../classes/localDrafts';
import { removeNames, removeUnsentWork } from '../v6/outbox/signOut';
import { onThisPhone } from '../v6/record/store/here';
import { seen } from '../v6/shell/seen';
import { useFeedback } from '../ui/ActionFeedback';
import { deviceStorage } from '../deviceStorage';

// M18 and M13: exact wording from the approved Login contracts (docs/product/login-session-stability).
// ONB-R18 (founder, 21 Dec 2026): one plain sentence, whether or not drafts were kept.
export const SIGNED_OUT_MESSAGE = "You've signed out.";
const OTHERS_NOT_TOLD = 'You are signed out here, but we could not reach the server, so your other devices may still be signed in. Sign in and choose "Sign out of all devices" again.';
export const SESSION_ENDED = shipped('reconnect.session-ended');
// M16: a confirmation link that could not sign this device in. Never claims the email is unverified.
export const LINK_NOT_SIGNED_IN = AUTH_COPY.LINK_OTHER_DEVICE;
export const LINK_UNUSABLE = shipped('auth.link-unusable');
// Which account is in the middle of a password reset. Kept where the sign-in is kept, so a
// reload, a closed page or app restart cannot open the workspace before a new password is saved (RC-03).
// Holds the account id, or while a link is being checked "pending", with the mark of the sign-in that was here before: a link that
// was refused, or never answered, must not ask that one for a new password (QA-DEF-14972).
// Which academy this person opened last, when it is not their own: "<person>:<academy>". Ids only; the server says each time whether it may still be opened, and as what (QA-DEF-13496).
const SPACE_KEY = 'parentplus.space.open.v1';
export type Academy = { id: string; name: string; timezone: string; currency: string; role?: 'owner' | 'admin' | 'coach' };
type AuthState = {
  module: 'coach' | 'parent';
  session: Session | null; loading: boolean; academy: Academy | null;
  academyLoading: boolean; error: string; recovery: boolean;
  reload: () => void; logout: (options?: { keepDrafts?: boolean; everywhere?: boolean }) => Promise<string | null>; dismissError: () => void;
  /** The account of the reset link while a new password is due: never the one that signed in meanwhile in another tab. */
  resetOf: { id: string; email?: string } | null;
  saveNewPassword: (password: string) => Promise<{ othersEnded: boolean; otherAccount: boolean; /** Nobody is signed in here any more: the sign-in comes next. */ signedOut?: boolean }>;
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
  // The sign-in the reset link gave. Its key saves the new password, whatever this browser's sign-in is by then.
  const [held, setHeld] = useState<Session | null>(null);
  const heldNow = useRef(held); heldNow.current = held;
  const recovery = !!held;
  const linkBusy = useRef(false);
  const [revision, setRevision] = useState(0);
  const draftCleanup = useRef<Promise<string | null>>(Promise.resolve(null));
  // True only while the coach themselves is signing out. Any other SIGNED_OUT
  // (service ended or revoked the session) must keep unsent drafts (C1.1a SS-04/05).
  const chosenSignOut = useRef(false);
  // Whose unsent work a sign-out removes: by the time the event arrives the session is gone.
  const lastUser = useRef<string | undefined>(undefined);
  /** Whose page this is from now on: also what its requests may go out as (shown.ts). */
  const belongsTo = (user: string | undefined) => { lastUser.current = user; showing(user); };
  // Cancel during a password reset ends the session but is not a request to delete drafts.
  const keepDraftsSignOut = useRef(false);
  // Set when the service (not the coach) ended the session, so a failing academy check
  // cannot replace the M18 message with a different error.
  const sessionEndedByService = useRef(false);
  // The coach's other tabs in this browser.
  const tabs = useRef<BroadcastChannel | null>(null);
  const [recheck, setRecheck] = useState(0);
  const [recoveryChecked, setRecoveryChecked] = useState('');

  // Nobody is signed in and no link is being checked: a link that was never answered signed nobody in, so its note must not ask whoever signs in next (QA-DEF-14975).
  const forgetUnansweredLink = async () => {
    try { if ((await deviceStorage.getItem(RECOVERY_KEY))?.startsWith('pending') && !linkBusy.current && !heldNow.current) await deviceStorage.removeItem(RECOVERY_KEY); } catch { /* No saved reset. */ }
  };

  /** What this tab knew of the person who left. One place for every way out: a sign-out, and a link whose sign-in was ended elsewhere. */
  const emptyTab = () => {
    if (Platform.OS === 'web') { try { clearFeedbackJourney(globalThis.sessionStorage); globalThis.sessionStorage.removeItem('parentplus.family-child.v1'); } catch { /* Account ownership is still checked before use. */ } }
    diagnostics.clear(); setAcademy(null); setSpaces([]); void deviceStorage.removeItem(RECOVERY_KEY).catch(() => undefined); void deviceStorage.removeItem(SPACE_KEY).catch(() => undefined);
    void clearPendingLocation(deviceStorage); // FB16 UX: a shared phone keeps no coarse location of the previous person
    void forgetKeptWeek(); // however the session ended: a typed week's class names can hold children's names (P267)
  };

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }
    let active = true;
    const { data } = supabase.auth.onAuthStateChange((event, next) => {
      // Do not await SDK calls inside this callback: the SDK waits for it, and a refresh would wait for itself.
      if (!active) return;
      if (next) setHeld(was => event === 'PASSWORD_RECOVERY' || was?.user.id === next.user.id ? next : was);
      const names = event === 'SIGNED_OUT' && !chosenSignOut.current ? removeNames({ owner: lastUser.current, keep: keepDraftsSignOut.current }).catch(() => undefined) : null;
      if (event === 'SIGNED_OUT' || (next && lastUser.current && next.user.id !== lastUser.current)) seen.forget(); // what the last coach's screens read is not the next one's
      if (event === 'SIGNED_OUT') {
        tabs.current?.postMessage('left');
        emptyTab(); setHeld(null); showing(undefined);
        // Invalidate observation writers synchronously; queued removal runs once.
        // Explicit logout awaits this same job instead of racing a second clear.
        if (!chosenSignOut.current && !keepDraftsSignOut.current) { sessionEndedByService.current = true; setError(SESSION_ENDED); }
        draftCleanup.current = !chosenSignOut.current ? Promise.resolve(null) : Promise.all([attendanceDrafts.clear(), observationDrafts.clear(), removeUnsentWork(lastUser.current),
          // Nothing typed at set-up (name, gender, subjects, academy) stays for the next person on a shared phone (P280 finding 17).
          onboardingDrafts.clearAll(), deviceStorage.removeItem(SUBJECT_KEY)]).then(() => null).catch(() => {
          const message = safeAuthFailure('SESSION_FAILURE', shipped('auth.drafts-not-cleared'));
          if (active) setError(message);
          return message;
        });
        // Told at once, so that a camera stops; and again when the phone is emptied, so that a tab with its own sign-in has come after that and may keep sounds (store.ts, `came`).
        void Promise.all([names, draftCleanup.current]).then(() => tabs.current?.postMessage('left'));
      }
      if (event === 'SIGNED_IN' && next && next.user.id !== lastUser.current) tabs.current?.postMessage('came'); // the sign-in is one for the browser: a window beside this one must not go on as the coach before
      if (next) belongsTo(next.user.id);
      setSession(next); setLoading(false);
    });
    void supabase.auth.getSession().then(({ data: value, error: failure }) => {
      if (!active) return;
      if (failure) setError(safeAuthFailure('SESSION_FAILURE', shipped('auth.session-not-restored')));
      else {
        // No sign-in is stored at all. Only this answer says so: without a connection the library's first event says "nobody" for a sign-in that merely could not be renewed, and that coach's work must stay.
        if (!value.session) { void forgetUnansweredLink(); void removeNames({ closed: true }).catch(() => undefined); void forgetKeptWeek(); } // ended while the app was closed
        setError(''); if (value.session) { belongsTo(value.session.user.id); void onThisPhone.sweep(); /* what ran out goes, whichever screen comes first */ } setSession(value.session); }
      setLoading(false);
    }).catch(() => {
      if (active) { setError(safeAuthFailure('SESSION_FAILURE', shipped('auth.device-not-restored'))); setLoading(false); }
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

  // QA-DEF-15164: each tab has a sign-in channel of its own (client.ts), so a sign-out in one never reached the others: a video stayed in their memory and a recording went on. Now a tab says that it left,
  // and every other one looks whether its own sign-in is still there; also when the coach comes back to it, for a browser without such messages.
  const someone = !!session;
  useEffect(() => {
    if (!supabase || Platform.OS !== 'web') return;
    let live = true, looking = false, again = false; const own = typeof BroadcastChannel === 'undefined' ? null : new BroadcastChannel('coachplus-sign-in'); tabs.current = own;
    // A link from an e-mail has a sign-in of its own: its page and what is typed there stay, whoever signs in or out elsewhere (QA-DEF-15034). Saving or leaving it looks at the browser's sign-in by itself.
    const link = () => linkBusy.current || !!heldNow.current;
    const look = async () => {
      const me = lastUser.current; if (!live || !someone || !me || link()) return; if (looking) { again = true; return; } looking = true;
      try {
        const { data, error: failure } = await supabase!.auth.getSession(); if (!live || failure || lastUser.current !== me || link()) return;
        if (data.session?.user.id === me) onThisPhone.arrive(me); // signed in here on its own: what it records may stay on the phone
        else if (data.session) { live = false; setSession(null); setTimeout(reopen, 0); } // somebody else is signed in now, and stays so
        else await supabase!.auth.signOut({ scope: 'local' });
      } catch { /* not known: as without a connection, the session stays */ } finally { looking = false; if (again) { again = false; void look(); } } // it may have changed since that look began
    };
    if (own) own.onmessage = e => { if (e.data === 'ended') reportSessionRejected(); else void look(); };
    const back = () => { if (!document.hidden) void look(); };
    document.addEventListener('visibilitychange', back); const off = onSignInChanged(() => void look());
    return () => { live = false; off(); document.removeEventListener('visibilitychange', back); own?.close(); if (tabs.current === own) tabs.current = null; };
  }, [someone]);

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
      try {
        const saved = await deviceStorage.getItem(RECOVERY_KEY), before = !!session && !!saved?.startsWith('pending:') && saved.split(':')[1] === sessionMark(session);
        if (before && !saved?.endsWith(':due')) { if (!linkBusy.current && !heldNow.current) await deviceStorage.removeItem(RECOVERY_KEY); } // a link that signed in meanwhile has written its own note (QA-DEF-14982)
        else if (saved?.startsWith('pending') && !linkBusy.current && session && signedInByPassword(session)) { if (!heldNow.current) await deviceStorage.removeItem(RECOVERY_KEY); } // a typed password is never the link's own sign-in, whatever the timing (A11)
        else if (saved === 'pending' && linkBusy.current && session && !heldNow.current) await deviceStorage.setItem(RECOVERY_KEY, `pending:${sessionMark(session)}`); // signed in by password while the link is checked: this one is not asked
        else if (live && session && saved && (saved === userId || (saved.startsWith('pending') && !linkBusy.current))) setHeld(was => was ?? session);
      } catch { /* No saved reset. */ }
      if (live) setRecoveryChecked(userId);
    })();
    return () => { live = false; };
  }, [userId]);
  useEffect(() => {
    if (held && !linkBusy.current) void deviceStorage.setItem(RECOVERY_KEY, held.user.id).catch(() => undefined);
  }, [held]);

  // Signed in: the address no longer asks for the sign-up form, which it would open again after a reload or a sign-out (QA-DEF-13002).
  useEffect(() => {
    if (userId && Platform.OS === 'web' && /\/signup\/?$/.test(globalThis.location?.pathname ?? '')) globalThis.history.replaceState({}, '', `${module === 'parent' ? '/parent' : '/'}${globalThis.location.search}`);
  }, [userId, module]);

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
        // The user and their own academy are asked side by side. Nothing of the academy is used, or its failure heard, before the server has confirmed this very user.
        // R6 C and G: a short first try, then one retry with the full budget (retry.ts). Refusals are never retried.
        const own = (id: string) => retryAfterShortFirstTry(signal => { const query = supabase!.from('academies').select('id,name,timezone,currency').eq('owner_id', id); return (signal ? query.abortSignal(signal) : query).maybeSingle(); });
        const early = module === 'parent' ? null : own(session.user.id); early?.catch(() => undefined);
        const user = await supabase.auth.getUser();
        // The server refuses this very sign-in (ended, or the account is gone): asked once more, then the sign-in page. Closing the page no longer ends it, so "Let's reconnect" would stand there for ever.
        if (user.error?.status === 401 || user.error?.status === 403) reportSessionRejected();
        if (user.error || !user.data.user) throw new Error('Session validation failed');
        if (!user.data.user.email_confirmed_at) {
          if (active) setError(shipped('auth.verify-email'));
          return;
        }
        if (module === 'parent') return;
        const ownerId = user.data.user.id;
        const result = await (early && ownerId === session.user.id ? early : own(ownerId));
        if (result.error) throw result.error;
        // Owners load through their own row (scoped to owner_id); anyone else asks the database for the academy they were granted as Admin or Coach.
        const staff = result.data ? null : await loadStaffAcademy(supabase).catch(() => null); // a failed lookup shows the setup screen (creating one's own academy grants nothing); it never grants a staff role
        const kept = await deviceStorage.getItem(SPACE_KEY).catch(() => null), last = kept?.startsWith(`${ownerId}:`) ? kept.slice(ownerId.length + 1) : null;
        if (last && last !== result.data?.id) {
          const list = await loadMySpaces(supabase).catch(() => null), open = list?.find(x => x.id === last);
          if (list && active) setSpaces(list);
          if (list && !open) void deviceStorage.removeItem(SPACE_KEY).catch(() => undefined); // taken away meanwhile
          if (open) { if (active) setAcademy(spaceToAcademy(open)); return; }
        }
        if (active) setAcademy(result.data ? { ...result.data, role: 'owner' } : staff);
        // FB16 S4a-UI: not awaited and fail-soft, so a missing or failing my_spaces never delays or breaks sign-in; the shell simply shows no switcher.
        void loadMySpaces(supabase).then(list => { if (active) setSpaces(list); }, () => { if (active) setSpaces([]); });
      } catch {
        if (active && !sessionEndedByService.current) setError(safeAuthFailure('ACADEMY_FAILURE', shipped('auth.workspace-not-loaded')));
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
        let kept: string | null = null;
        if (parsed.recovery) {
          linkBusy.current = true;
          const before = await supabase!.auth.getSession().then(r => r.data.session, () => null);
          kept = await deviceStorage.getItem(RECOVERY_KEY).catch(() => null);
          if (!before || kept !== before.user.id) kept = null; // only a reset of this very sign-in is still due if the new link fails
          await deviceStorage.setItem(RECOVERY_KEY, before ? `pending:${sessionMark(before)}${kept ? ':due' : ''}` : 'pending').catch(() => undefined);
        }
        const result = await supabase!.auth.exchangeCodeForSession(parsed.code,parsed.flowId?{flowId:parsed.flowId}:undefined).catch((error: unknown) => ({ error, data: null }));
        if (result.error || !result.data) {
          if (parsed.recovery) await (kept ? deviceStorage.setItem(RECOVERY_KEY, kept) : deviceStorage.removeItem(RECOVERY_KEY)).catch(() => undefined);
          throw result.error ?? new Error('No session');
        }
        // A new session arrived by link: check the account and academy again.
        linkBusy.current = false;
        const given = result.data.session;
        if (parsed.recovery && given) await deviceStorage.setItem(RECOVERY_KEY, given.user.id).catch(() => undefined);
        if (active) { setHeld(parsed.recovery ? given : null); setError(''); setRecheck(value => value + 1); }
      } catch {
        if (!active) return;
        setLinkFailed(recoveryLink ? 'recovery' : 'confirm'); // Reported once the stored session has been restored (see effect below).
      } finally { linkBusy.current = false; }
    };
    if (Platform.OS === 'web') void handle(globalThis.location.href);
    else {
      void Linking.getInitialURL().then(url => { if (url && active) void handle(url); });
    }
    const subscription = Linking.addEventListener('url', event => { void handle(event.url); });
    return () => { active = false; subscription.remove(); };
  }, []);

  // After a reset link this tab belongs to whoever is signed in here: what the screens of the link's account had read is not theirs, as when the sign-in library tells of a change.
  /** The sign-in this browser holds now. `gone`: there is none, and that is known; not when it only cannot be read (no connection). */
  const stored = () => supabase!.auth.getSession().then(r => ({ here: r.data.session, gone: !r.error && !r.data.session }), () => ({ here: null, gone: false }));
  /** Nobody is signed in here any more: this tab lets go of the person of its link, as after any sign-out (QA-DEF-15035). */
  const letGo = () => { emptyTab(); void removeNames({ closed: true }).catch(() => undefined); seen.forget(); belongsTo(undefined); setSession(null); setError(''); };
  const takeOver = (here: Session) => { if (lastUser.current !== here.user.id) { seen.forget(); void clearPendingLocation(deviceStorage); } belongsTo(here.user.id); setSession(here); };

  const logout = useCallback(async (options?: { keepDrafts?: boolean; everywhere?: boolean }) => {
    if (!supabase) return null;
    dismiss();
    const link = heldNow.current;
    if (link) {
      // Cancelling a reset while another account signed in in another tab: only the link's sign-in ends.
      const { here } = await stored();
      if (here && here.user.id !== link.user.id) {
        await endSessionsWithKey(link.access_token, 'local');
        setHeld(null); takeOver(here); void deviceStorage.removeItem(RECOVERY_KEY).catch(() => undefined);
        return null;
      }
    }
    try {
      // End this device session. Account deletion and other-device logout are separate.
      if (options?.keepDrafts) keepDraftsSignOut.current = true; else chosenSignOut.current = true;
      const result = await supabase.auth.signOut({ scope: options?.everywhere ? 'global' : 'local' });
      if (result.error) throw result.error;
      // The coach is out here already (client.ts); the server hears of it now, or not at all, and nobody waits for that. When it has ended the sign-in, a tab that still goes on with it asks the server.
      void Promise.resolve((result as SignedOut).told).then(told => {
        if (told !== false) tabs.current?.postMessage('ended');
        else if (options?.everywhere && !lastUser.current) setError(OTHERS_NOT_TOLD);
      });
      belongsTo(undefined);
      setSession(null); setAcademy(null); setError(''); setHeld(null); diagnostics.clear();
      const cleanupError = await draftCleanup.current;
      if (cleanupError) { setError(cleanupError); return cleanupError; }
      await diagnostics.flush();
      show({ kind: 'success', title: 'Signed out', message: SIGNED_OUT_MESSAGE, source: 'auth-sign-out' });
      return null;
    } catch { return safeAuthFailure('AUTH_FAILURE', shipped('auth.sign-out-failed')); }
    finally { chosenSignOut.current = false; keepDraftsSignOut.current = false; }
  }, [show, dismiss]);

  const saveNewPassword = useCallback(async (password: string) => {
    const link = heldNow.current;
    if (!supabase || !link) throw Object.assign(new Error('No reset link'), { status: 401, code: '' });
    // The browser's sign-in is asked only for a renewed key of the same account; no other key is ever used.
    const { here, gone } = await stored(), same = here?.user.id === link.user.id;
    const token = same ? here!.access_token : link.access_token;
    await setPasswordWithKey(token, password);
    // Nobody else holds the link's own sign-in when another account is signed in here, so it ends too.
    const othersEnded = await endSessionsWithKey(token, same ? 'others' : 'global');
    if (here && !same) takeOver(here);
    // The two requests take their time: somebody may have signed in meanwhile, and then this tab is theirs.
    const then = gone ? await stored() : null; if (then?.here) takeOver(then.here); else if (then?.gone) letGo(); // the page itself closes with finishRecovery, after it has said that the password was saved
    const whose = then?.here ?? here;
    return { othersEnded, otherAccount: !!whose && whose.user.id !== link.user.id, ...(then?.gone && { signedOut: true }) };
  }, []);

  return <Context.Provider value={{ module, session, loading, academy,
    academyLoading: academyLoading || (!!session && (checkedSession !== session.user.id || recoveryChecked !== session.user.id)), error, recovery,
    reload: () => { setLoading(true); setRevision(x => x + 1); }, logout,
    dismissError: () => setError(''), resetOf: held ? { id: held.user.id, email: held.user.email } : null, saveNewPassword, finishRecovery: () => { setHeld(null); void deviceStorage.removeItem(RECOVERY_KEY).catch(() => undefined); }, refreshAcademy: () => setRevision(x => x + 1),
    spaces, selectSpace: id => { const sp = spaces.find(x => x.id === id); if (!sp) return; setAcademy(spaceToAcademy(sp)); const user = session?.user.id; void (sp.isOwn || !user ? deviceStorage.removeItem(SPACE_KEY) : deviceStorage.setItem(SPACE_KEY, `${user}:${sp.id}`)).catch(() => undefined); } }}>{children}</Context.Provider>;
}

export function useAuth() {
  const value = useContext(Context);
  if (!value) throw new Error('Auth provider missing');
  return value;
}
