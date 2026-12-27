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
import { CoachArriving } from './Arriving';
import { later } from './Later';
import { fetchAll } from './part';
import { EARLIER, HOME, INSIDE } from './parts';

const RETRY_MS = 15_000;
/** Again when the connection returns, or after a while: a phone does not always say it was offline. */
const again = (go: () => void) => {
  const web = Platform.OS === 'web' && typeof window !== 'undefined', timer = setTimeout(now, RETRY_MS); function now() { stop(); go(); }
  const stop = () => { clearTimeout(timer); if (web) window.removeEventListener('online', now); };
  if (web) window.addEventListener('online', now); return stop;
};
const Arriving = ({ retry }: { retry?: () => void }) => <CoachArriving academy={useAuth().academy} retry={retry} />;
const Shell = later(HOME, m => m.V6Shell, Arriving), Earlier = later(EARLIER, m => m.default, Arriving);

/** Said on the page, for whoever tests it without a connection: from here on nothing of the app is missing. */
const whole = () => { if (Platform.OS === 'web' && typeof document !== 'undefined') document.documentElement.dataset.parts = 'here'; };
/** Nothing on the screen waits for this. */
function Ahead() {
  const inside = !!useAuth().session;
  // Signed out: only what the next step opens. Signed in: all of it, so that a coach in a hall without a connection can open every screen.
  useEffect(() => fetchAll([INSIDE, HOME], again), []);
  useEffect(() => {
    if (!inside) return; let live = true, stop: (() => void) | undefined;
    const rest = () => HOME.load().then(m => { if (live) stop = fetchAll([...m.SHELL_PARTS, EARLIER], again, whole); }, () => { if (live) stop = again(() => { void rest(); }); });
    void rest(); return () => { live = false; stop?.(); };
  }, [inside]);
  return null;
}
export default function Coach() {
  return <ErrorBoundary coach><FeedbackProvider><AuthProvider><Ahead /><V6Look><AuthGate render={exitPreview => coachV6()
    ? <Shell earlier={(v6: EarlierBridge | null) => <Earlier exitPreview={exitPreview} v6={v6} />} /> : <Earlier exitPreview={exitPreview} v6={null} />} /></V6Look></AuthProvider></FeedbackProvider></ErrorBoundary>;
}
