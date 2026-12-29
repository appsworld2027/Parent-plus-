// Opens V6 screens by route, draws the background and the bars around them, and shows the earlier app for a screen V6 has not replaced yet.
import '../../library/home'; // its words, before anything that shows them
import React, { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { homeStands } from '../../start/stands';
import { onThisPhone } from '../record/store/here';
import { startTidy } from '../record/store/tidy';
import { useFeedback } from '../../ui/ActionFeedback';
import { RecordHere } from '../../ui/v6/bars';
import { SCREEN, useBack } from '../../ui/v6/back';
import { coachV6 } from '../../ui/v6/flag';
import { Stage } from '../../ui/v6/kit';
import { TextSize, useLook } from '../../ui/v6/look';
import { Ask } from '../../ui/v6/Sheet';
import { questionAsked } from '../../ui/v6/still';
import { Toast } from '../../ui/v6/Toast';
import { OutboxHost } from '../outbox/Host';
import { ShellContext, type Shell } from './context';
import './courses';
import { Opening } from '../more/Opening';
import { START, step, type Move } from './nav';
import { seen } from './seen';
import { RecordSheet, ReviewSheet, START_ORDER, lanes, more, screenFor } from './registry';
import { EARLIER_ROUTE, ROUTES, type EarlierScreen } from './routes';
import type { SheetAsk } from './sheets';

/** How the earlier app talks to the shell. null while V6 is switched off. */
/** Where a failure that stays comes from: leaving its screen takes only this away. */
const FAILED = 'v6-failed';
export type EarlierBridge = {
  screen: EarlierScreen;
  /** A V6 screen opened it, so Back is shown and returns there. */
  opened: boolean;
  /** The earlier app is about to open `next`. true: V6 has that screen and opens it instead. */
  take: (next: EarlierScreen) => boolean;
  /** Back from an earlier screen that a V6 screen opened. false: nothing behind it. */
  back: () => boolean;
};
export { SHELL_PARTS } from './registry';
export { askAhead } from '../today/ahead';
export const START_LIMIT_MS = 4000;
type Props = { earlier: (bridge: EarlierBridge | null) => React.ReactNode };
export function V6Shell(props: Props) { return coachV6() ? <><OutboxHost /><Shelled {...props} /></> : <>{props.earlier(null)}</>; }

function Shelled({ earlier }: Props) {
  const auth = useAuth(), { show, dismiss } = useFeedback(), look = useLook();
  const [state, move] = useReducer(step, START), [waiting, setWaiting] = useState(false), [asking, setAsking] = useState<(() => void) | null>(null), [sheet, setSheet] = useState<(SheetAsk & { n: number }) | null>(null);
  const held = useRef(false), hold = useCallback((on: boolean) => { held.current = on; }, []);
  const now = useRef(state); now.current = state;
  const leave = useCallback((then: () => void) => { if (held.current) { questionAsked(); setAsking(() => then); } else then(); }, []), attempt = useCallback((next: Move) => leave(() => move(next)), [leave]);
  const userId = auth.session?.user.id, academyId = auth.academy?.id ?? null, role = auth.academy?.role ?? 'coach';
  const [ready, setReady] = useState(() => !START_ORDER.some(l => lanes[l].start));
  useEffect(() => {
    let live = true; if (!userId) { setReady(true); return; }
    void (async () => {
      // Asked side by side, each with a time limit, and heard in order: a slow or broken lane never keeps the app closed.
      const answers = START_ORDER.map(l => Promise.race([Promise.resolve(lanes[l].start?.({ userId, academyId, role }) ?? null).catch(() => null), new Promise<null>(r => { setTimeout(r, START_LIMIT_MS, null); })]));
      for (const answer of answers) { const route = await answer; if (!live) return; if (route) { move({ type: 'replace', route }); break; } }
      setReady(true);
    })();
    return () => { live = false; };
  }, [userId]); // eslint-disable-line react-hooks/exhaustive-deps -- once per signed-in coach
  useEffect(() => seen.reached(), [state.at]); // the next screen says itself whether it could be read
  useEffect(() => { if (ready && state.at.route !== 'today') homeStands(); }, [ready, state.at]); // Today says it itself, once its facts are here
  useEffect(() => setAsking(null), [state.at]); // a save that finished meanwhile has left the screen: the question goes with it
  const at = state.at, Screen = at.route ? screenFor(at.route) : more[at.earlier] ?? null;
  useEffect(() => () => dismiss(FAILED), [at, dismiss]); // a failure that stays belongs to its screen
  // Each opening is a new sheet, also when one opens the other. A sheet that has gone closes nothing that came after it.
  const opened = useRef(0), openSheet = useCallback((next: SheetAsk) => setSheet({ ...next, n: ++opened.current }), []), record = useCallback(() => openSheet({ sheet: 'record', ask: {} }), [openSheet]);
  const closeSheet = (n: number) => setSheet(now => (now?.n === n ? null : now));
  useEffect(() => setSheet(null), [userId]);
  // What ran out on this phone, and what another coach left on it, is deleted when the app opens and while it stays open (V6-GAP-30). No screen waits for it.
  useEffect(() => (userId ? startTidy(onThisPhone, userId) : undefined), [userId]);
  // The phone's and the browser's Back: every screen behind, then Today. On Today with nothing behind they leave the app, as on any phone.
  const behind = state.behind.length;
  // Work that ends on a screen the coach has left moves nothing: only the screen that is shown may go anywhere.
  const visit = useRef({ at: '', n: 0 }), place = `${behind}|${at.route ?? at.earlier}`; if (visit.current.at !== place) visit.current = { at: place, n: visit.current.n + 1 };
  // One function for the screen's Back and its title's: the history counts them as the same step (backStack.ts).
  const n = visit.current.n, back = useCallback(() => { if (visit.current.n === n) attempt({ type: 'back' }); }, [attempt, n]);
  useBack(SCREEN, back, ready ? behind || (at.route === 'today' ? 0 : 1) : 0);
  const shell = useMemo<Shell>(() => { const mine = <A extends unknown[]>(go: (...a: A) => void) => (...a: A) => { if (visit.current.n === n) go(...a); }; return {
    route: at.route, params: at.params, waiting, setWaiting, hold, leave, go: mine((route, params) => attempt({ type: 'go', route, params })), to: mine(route => attempt({ type: 'to', route })), replace: mine((route, params) => { held.current = false; move({ type: 'replace', route, params }); }),
    back, behind: behind > 0, tab: mine(route => attempt({ type: 'tab', route })), earlier: mine((screen, params) => attempt({ type: 'earlier', screen, params })),
    record: (ask = {}) => openSheet({ sheet: 'record', ask }), review: (ask = {}) => openSheet({ sheet: 'review', ask }),
    toast: (message, ms = 2300) => { if (ms !== 'stays') { show({ kind: 'success', title: '', message, source: 'v6', autoDismissMs: ms }); return; } const failed = { kind: 'error', title: '', message, source: FAILED } as const; show(failed); return () => dismiss(failed); },
  }; }, [at, n, behind, back, waiting, attempt, hold, leave, show, dismiss, openSheet]);
  if (!ready) return <Opening inside timeZone={auth.academy?.timezone} />;
  if (!Screen) {
    const screen = at.route ? ROUTES[at.route].earlier : at.earlier;
    return <ShellContext.Provider value={shell}><React.Fragment key={`${state.behind.length}-${at.route ?? at.earlier}`}>{earlier({
      screen, opened: !!state.behind.length,
      take: next => { const route = EARLIER_ROUTE[next]; if (!route || !screenFor(route)) return false; move(route === ROUTES[route].tab ? { type: 'tab', route } : { type: 'go', route }); return true; },
      back: () => { if (!now.current.behind.length) return false; move({ type: 'back' }); return true; },
    })}</React.Fragment></ShellContext.Provider>;
  }
  return <ShellContext.Provider value={shell}><RecordHere.Provider value={record}>
    <Stage glow={look.c.glow} base={look.c.base} testID={at.route ? `v6-${at.route}` : `v6-more-${at.earlier.toLowerCase()}`}>
      <View style={{ flex: 1 }}><Screen key={at.route ?? at.earlier} params={at.params} /></View>
      <Toast overBar={!at.route || ROUTES[at.route].bottomBar} />
    </Stage>
    <TextSize><Ask visible={!!asking} title={look.t('shell.leave-title')} message={look.t('shell.leave-message')} yes={look.t('shell.leave')} no={look.t('shell.keep-editing')}
      onNo={() => setAsking(null)} onYes={() => { held.current = false; asking?.(); setAsking(null); }} /></TextSize>
    {sheet?.sheet === 'record' && <RecordSheet key={sheet.n} ask={sheet.ask} onClose={() => closeSheet(sheet.n)} />}
    {sheet?.sheet === 'review' && <ReviewSheet key={sheet.n} ask={sheet.ask} onClose={() => closeSheet(sheet.n)} />}
  </RecordHere.Provider></ShellContext.Provider>;
}
