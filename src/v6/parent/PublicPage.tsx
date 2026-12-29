// The page behind /c/<ref> (V6-R-32): no account, no app around it. Unknown, switched off and never published look the same.
import '../../library/guest'; // its words, before anything that shows them
import React, { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { recordViewOnce, headForLoad, headMetaEntries } from '../../coachpage/visit';
import type { PageRef } from '../../coachpage/pageV2';
import type { PageEventClient } from '../../analytics/record';
import { supabase } from '../../auth/client';
import { deviceStorage } from '../../deviceStorage';
import { linkPicture, refreshRelease, savedRelease, type Release } from '../../library';
import { SCREEN, useBack } from '../../ui/v6/back';
import { Stage } from '../../ui/v6/kit';
import { LookProvider, NOBODY, useLook } from '../../ui/v6/look';
import { Loading, EmptyCard } from '../../ui/v6/states';
import { MessageCard } from '../../ui/v6/parts';
import { useOnline } from '../../ui/useOnline';
import { ShellContext, type Shell } from '../shell/context';
import { FullScreen } from '../shell/Frame';
import type { Params } from '../shell/nav';
import type { RouteName } from '../shell/routes';
import { guestWording, loadGuestPage } from './data';
import type { ParentPage } from './page';
import { AskPage, CoachLooks, EnquirePage, OpenPage } from './Screens';

const nothing = () => undefined;
const WORDING = 'parentplus.wording.v1', store = { get: () => deviceStorage.getItem(WORDING), set: (v: string) => deviceStorage.setItem(WORDING, v) };
type At = { route: RouteName; params: Params };
const OPEN: At = { route: 'par_open', params: {} };
type Step = { go: At } | 'back';
/** The three screens as a small stack that the browser's own Back button also follows. */
function useGuestShell(): Shell {
  const [stack, step] = useReducer((s: At[], m: Step) => (m === 'back' ? (s.length > 1 ? s.slice(0, -1) : s) : [...s, m.go]), [OPEN]);
  const at = stack[stack.length - 1], behind = stack.length - 1, back = useCallback(() => step('back'), []);
  useBack(SCREEN, back, behind);
  return useMemo(() => {
    const go = (route: RouteName, params: Params = {}) => step({ go: { route, params } });
    return { route: at.route, params: at.params, guest: true, go, to: go, replace: go, back, behind: behind > 0, tab: nothing, earlier: nothing, toast: nothing, record: nothing, review: nothing, waiting: false, setWaiting: nothing, hold: nothing, leave: then => then() };
  }, [at, back, behind]);
}
function Themed({ children }: React.PropsWithChildren) { const { c } = useLook(), { route } = React.useContext(ShellContext)!; return <Stage glow={c.glow} base={c.base} testID={`v6-${route}`} ownTitle>{children}</Stage>; }

export function PublicPage({ pageRef }: { pageRef: PageRef }) {
  const shell = useGuestShell(), [state, setState] = useState<ParentPage | null | 'loading' | 'error'>('loading'), [again, setAgain] = useState(0), [release, setRelease] = useState<Release | null>(null);
  useEffect(() => { void savedRelease(store).then(async kept => { if (kept) setRelease(kept); if (supabase) setRelease(await refreshRelease(guestWording, store, kept)); }).catch(nothing); }, []);
  useEffect(() => {
    let live = true; setState('loading');
    const head = (p: ParentPage | null) => { if (typeof document === 'undefined') return; const h = headForLoad(p && { ...p.page, coach_name: p.name }, pageRef.kind, linkPicture(p?.read ? p : null) ?? undefined /* the name and the picture api/coach-head.ts shows */); document.title = h.title;
      for (const [attr, key, value] of headMetaEntries(h)) { let el = document.head.querySelector(`meta[${attr}="${key}"]`); if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); } el.setAttribute('content', value); } };
    loadGuestPage(pageRef).then(p => { if (!live) return; setState(p); head(p); if (p) void recordViewOnce(supabase as unknown as PageEventClient, pageRef); }).catch(() => { if (live) { setState('error'); head(null); } });
    return () => { live = false; };
  }, [pageRef.kind, pageRef.ref, again]); // eslint-disable-line react-hooks/exhaustive-deps -- the ref is two words
  return <SafeAreaProvider><LookProvider coach={NOBODY} saved={{}} release={release} change={nothing}><ShellContext.Provider value={shell}>
    {state === 'loading' || state === 'error' || !state ? <Themed><Message state={state} onRetry={() => setAgain(n => n + 1)} /></Themed>
      : <CoachLooks page={state}><Themed><Screens page={state} shell={shell} /></Themed></CoachLooks>}
  </ShellContext.Provider></LookProvider></SafeAreaProvider>;
}
function Message({ state, onRetry }: { state: null | 'loading' | 'error'; onRetry: () => void }) {
  const { t } = useLook(), online = useOnline();
  return <FullScreen>{state === 'loading' ? <Loading /> : state === 'error' ? <View testID="v6-error"><MessageCard alert icon="⚠️" title={t('shell.error-title')} message={t(online ? 'par_open.error-online' : 'par_open.error-offline') /* a visitor has no work here (QA-DEF-13854) */} action={t('shell.try-again')} onPress={onRetry} /></View> : <View testID="public-unavailable"><EmptyCard title={t('par_open.unavailable-title')} message={t('par_open.unavailable')} /></View>}</FullScreen>;
}
function Screens({ page, shell }: { page: ParentPage; shell: Shell }) {
  return shell.route === 'par_faq' ? <AskPage page={page} /> : shell.route === 'par_enq' ? <EnquirePage page={page} message={shell.params.message} /> : <OpenPage page={page} />;
}
