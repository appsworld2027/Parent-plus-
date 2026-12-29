// The coach's way in: session, look and sign-in. The app behind it comes in parts, in the order they are needed, while the coach reads and types; once they are here everything opens without a connection.
import React, { useEffect } from 'react';
import { Platform } from 'react-native';
import { AuthGate } from '../auth/AuthGate';
import { AuthProvider, useAuth } from '../auth/AuthProvider';
import { ErrorBoundary } from '../ErrorBoundary';
import { FeedbackProvider } from '../ui/ActionFeedback';
import { coachV6 } from '../ui/v6/flag';
import type { EarlierBridge } from '../v6/shell/V6Shell';
import { V6Look } from '../v6/shell/V6Look';
import { again } from './again';
import { CoachArriving } from './Arriving';
import { insist } from './files';
import { later } from './Later';
import { fetchAll } from './part';
import { signInKept } from './kept';
import { EARLIER, HOME, INSIDE, SET_UP, earlierLetters } from './parts';
import { onceHomeStands } from './stands';

const Arriving = ({ retry }: { retry?: () => void }) => <CoachArriving academy={useAuth().academy} retry={retry} />;
const Shell = later(HOME, m => m.V6Shell, Arriving), EarlierApp = later(EARLIER, m => m.default, Arriving);
function Earlier(p: React.ComponentProps<typeof EarlierApp>) { useEffect(() => { void earlierLetters(); }, []); return <EarlierApp {...p} />; }

/** Said on the page, for whoever tests it without a connection: from here on nothing of the app is missing. */
const whole = () => { if (Platform.OS === 'web' && typeof document !== 'undefined') document.documentElement.dataset.parts = 'here'; };
/** Nothing on the screen waits for this. */
function Ahead() {
  const inside = !!useAuth().session;
  // Signed out: only what the next step opens. Signed in: all of it, so that a coach in a hall without a connection can open every screen; but once Home stands, or its own facts share a slow line with files nobody waits for (PR #965).
  useEffect(() => fetchAll(signInKept() ? [INSIDE, HOME] : [INSIDE, HOME, SET_UP], again, undefined, insist), []);
  useEffect(() => {
    if (!inside) return; let live = true, stop: (() => void) | undefined;
    const rest = () => HOME.load().then(m => { if (live) stop = onceHomeStands(() => { stop = fetchAll([SET_UP, ...m.SHELL_PARTS, EARLIER], again, whole, insist); }); }, () => { if (live) stop = again(() => { void rest(); }); });
    void rest(); return () => { live = false; stop?.(); };
  }, [inside]);
  return null;
}
export default function Coach() {
  return <ErrorBoundary coach><FeedbackProvider><AuthProvider><Ahead /><V6Look><AuthGate render={exitPreview => coachV6()
    ? <Shell earlier={(v6: EarlierBridge | null) => <Earlier exitPreview={exitPreview} v6={v6} />} /> : <Earlier exitPreview={exitPreview} v6={null} />} /></V6Look></AuthProvider></FeedbackProvider></ErrorBoundary>;
}
