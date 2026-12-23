// The page behind /c/<ref> (V6-R-32): no account, no app around it. Unknown, switched off and never published look the same.
import React, { useCallback, useEffect, useMemo, useReducer, useState } from 'react';
import { Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { recordViewOnce, headForLoad, headMetaEntries } from '../../coachpage/PublicCoachPage';
import type { PageRef } from '../../coachpage/pageV2';
import type { PageEventClient } from '../../analytics';
import { supabase } from '../../auth/client';
import { deviceStorage } from '../../deviceStorage';
import { refreshRelease, savedRelease, type Release } from '../../library';
import { Stage } from '../../ui/v6/kit';
import { LookProvider, NOBODY, useLook } from '../../ui/v6/look';
import { ErrorCard, Loading, EmptyCard } from '../../ui/v6/states';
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
const browser = Platform.OS === 'web' && typeof window !== 'undefined' ? window : null;
/** The three screens as a small stack that the browser's own Back button also follows. */
function useGuestShell(): Shell {
  const [stack, step] = useReducer((s: At[], m: Step) => (m === 'back' ? (s.length > 1 ? s.slice(0, -1) : s) : [...s, m.go]), [OPEN]);
  useEffect(() => { const back = () => step('back'); browser?.addEventListener('popstate', back); return () => browser?.removeEventListener('popstate', back); }, []);
  const at = stack[stack.length - 1], back = useCallback(() => { if (browser) browser.history.back(); else step('back'); }, []);
  return useMemo(() => {
    const go = (route: RouteName, params: Params = {}) => { browser?.history.pushState(null, '', browser.location.href); step({ go: { route, params } }); };
    return { route: at.route, params: at.params, go, replace: go, back, tab: nothing, earlier: nothing, toast: nothing, waiting: false, setWaiting: nothing, hold: nothing };
  }, [at, back]);
}
function Themed({ children }: React.PropsWithChildren) { const { c } = useLook(), { route } = React.useContext(ShellContext)!; return <Stage glow={c.glow} base={c.base} testID={`v6-${route}`} ownTitle>{children}</Stage>; }

export function PublicPage({ pageRef }: { pageRef: PageRef }) {
  const shell = useGuestShell(), [state, setState] = useState<ParentPage | null | 'loading' | 'error'>('loading'), [again, setAgain] = useState(0), [release, setRelease] = useState<Release | null>(null);
  useEffect(() => { void savedRelease(store).then(async kept => { if (kept) setRelease(kept); if (supabase) setRelease(await refreshRelease(guestWording, store, kept)); }).catch(nothing); }, []);
  useEffect(() => {
    let live = true; setState('loading');
    const head = (p: ParentPage | null) => { if (typeof document === 'undefined') return; const h = headForLoad(p?.page ?? null, pageRef.kind); document.title = h.title;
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
  const { t } = useLook();
  return <FullScreen>{state === 'loading' ? <Loading /> : state === 'error' ? <ErrorCard onRetry={onRetry} /> : <View testID="public-unavailable"><EmptyCard title={t('par_open.unavailable-title')} message={t('par_open.unavailable')} /></View>}</FullScreen>;
}
function Screens({ page, shell }: { page: ParentPage; shell: Shell }) {
  return shell.route === 'par_faq' ? <AskPage page={page} /> : shell.route === 'par_enq' ? <EnquirePage page={page} message={shell.params.message} /> : <OpenPage page={page} />;
}
