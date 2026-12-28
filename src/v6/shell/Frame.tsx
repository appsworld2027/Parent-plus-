// The three frames of V6: a tab screen, an inner page, and a full screen without bars. Body scrolls and carries the coach's text size.
import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, type ViewStyle } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { BottomBar, TopBar } from '../../ui/v6/bars';
import { STATUS_BAR, TitleBar, useBottomSpace, useTopSpace } from '../../ui/v6/kit';
import { TextSize, useLook } from '../../ui/v6/look';
import { HeadingLevel, ScreenName, UnseenHeading } from '../../ui/v6/place';
import { OwnButtons } from '../../ui/v6/dock';
import { HereOffline, ScreenFailed, type Trouble } from '../../ui/v6/states';
import { OutboxNotice } from '../outbox/Notice';
import { FixedArea } from '../../ui/v6/body';
import { useShell, type Shell } from './context';
import { ROUTES } from './routes';

type BodyProps = React.PropsWithChildren<{ /** V6's 6, unless the screen starts lower. */ paddingTop?: number; contentStyle?: ViewStyle; scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>>; /** How high the part between the title and the menu is, each time that changes; the fixed button bar and the keyboard change nothing in it. */ onRoom?: (height: number) => void; /** The page is the light parent page. */ paper?: boolean }>;
export function Body({ children, paddingTop = 6, contentStyle, scrollRef, onRoom, paper }: BodyProps) {
  const shell = useShell(), bars = menuUnder(shell), bottom = useBottomSpace();
  return <KeyboardAvoidingView onLayout={onRoom && (e => onRoom(e.nativeEvent.layout.height))} style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><FixedArea menu={!!shell.route && bars}>{({ tight, docked, onSize, inner }) => <ScrollView ref={el => { inner.scroll(el); if (typeof scrollRef === 'function') scrollRef(el); else if (scrollRef) scrollRef.current = el; }} innerViewRef={inner.phone as never} onContentSizeChange={onSize} testID="v6-body" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }}
    contentContainerStyle={[{ paddingTop, paddingHorizontal: 16, paddingBottom: docked ? 12 : bars ? 30 /* Record stands over the end of the page (V6.6) */ : (tight ? 10 : 22) + bottom }, contentStyle]}><TextSize>{bars ? <OwnButtons><OutboxNotice /></OwnButtons> : <HereOffline paper={paper} />}{children}</TextSize></ScrollView>}</FixedArea></KeyboardAvoidingView>;
}
/** The coach's menu is under this screen. Never for a parent, whatever the route says (V6-R-70). */
const menuUnder = ({ route, guest }: Pick<Shell, 'route' | 'guest'>) => !guest && (!route || ROUTES[route].bottomBar);
function Bottom() { const shell = useShell(), { route, tab } = shell; return route && menuUnder(shell) ? <BottomBar tab={ROUTES[route].tab} onTab={tab} /> : null; }
function LogoBar() {
  const { go, waiting } = useShell(), timeZone = useAuth().academy?.timezone;
  return <TopBar timeZone={timeZone} waiting={waiting} onBell={() => go('notif')} onMenu={() => go('menu')} />;
}
/** Its usual top, or V6's own: the title of a screen that could not load, the logo bar of one that is loading. V6 has no Back there; a screen without the bottom bar
    keeps its title and Back, or there would be no way out, and so does the menu, which V6 never shows loading. */
function Framed({ top, logo = false, body }: { /** The title bar, or on a tab only its name. */ top: React.ReactNode; /** A tab: the logo bar is its usual top too. */ logo?: boolean; body: BodyProps }) {
  const shell = useShell(), { t } = useLook(), [state, tell] = useState<Trouble>(null), value = useMemo(() => ({ state, tell }), [state]), bars = !!shell.route && menuUnder(shell);
  const own = state === 'failed' || (state === 'loading' && bars && shell.route !== 'menu');
  return <ScreenFailed.Provider value={value}><View style={{ flex: 1 }}>{!own ? top : state === 'failed' && <TitleBar title={t('shell.error-screen')} onBack={bars ? undefined : shell.back} />}
    {/* One bar in one place: when the rows arrive it is the same one, and Menu keeps the focus and the finger. */}
    {(own ? state === 'loading' : logo) && <LogoBar />}<Body {...body} {...own && { paddingTop: undefined }} /><Bottom /></View></ScreenFailed.Provider>;
}
/** Today, Classes, Students and Feedback. */
export function TabScreen(props: BodyProps) {
  const { route } = useShell(), tab = (route && ROUTES[route].tab) || 'today', name = useLook().t(`common.${tab}`);
  // A screen that could not load is named by that title instead; one that is loading by its kind (place.tsx).
  return <Framed logo top={tab === 'today' ? <UnseenHeading name={name} /> : <ScreenName name={name} />} body={props} />;
}
/** Every screen with a title. `back={false}`: no Back button. */
export function Page({ title, sub, back = true, onBack, backName, right, ...body }: BodyProps & { /** Left out: the screen has its name in its own words (Building). */ title?: string; /** What Back says there. */ backName?: string; /** Buttons at the end of the title: HeadButton. */ right?: React.ReactNode; sub?: string; back?: boolean; /** Where Back goes when it is not the screen behind. */ onBack?: () => void }) {
  const shell = useShell(), { t } = useLook();
  return <Framed top={<TitleBar title={title} names={shell.route === 'menu' ? t('common.menu') : undefined} sub={sub} onBack={back ? onBack ?? shell.back : undefined} back={backName} right={right} />} body={body} />;
}
/** Sent: no bar at all, only the phone's own clock row. */
export function FullScreen(props: BodyProps) { const top = useTopSpace(); return <View style={{ flex: 1, paddingTop: Math.max(top, STATUS_BAR) }}><HeadingLevel.Provider value={1}><Body {...props} /></HeadingLevel.Provider></View>; }
