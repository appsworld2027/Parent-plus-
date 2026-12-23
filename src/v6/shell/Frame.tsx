// The three frames of V6: a tab screen, an inner page, and a full screen without bars. Body scrolls and carries the coach's text size.
import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, type ViewStyle } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { BottomBar, TopBar } from '../../ui/v6/bars';
import { STATUS_BAR, TitleBar, useBottomSpace, useTopSpace } from '../../ui/v6/kit';
import { TextSize, useLook } from '../../ui/v6/look';
import { HeadingLevel, ScreenName, UnseenHeading } from '../../ui/v6/place';
import { OfflineBanner, ScreenFailed } from '../../ui/v6/states';
import { useOnline } from '../../ui/useOnline';
import { OutboxNotice } from '../outbox/Notice';
import { useShell } from './context';
import { ROUTES } from './routes';

type BodyProps = React.PropsWithChildren<{ /** V6's 6, unless the screen starts lower. */ paddingTop?: number; contentStyle?: ViewStyle; scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>> }>;
/** Setup, Building, Sent and the parent's page: nothing waits on the phone there, so the line only says what to do. */
function HereOffline() { const { t } = useLook(), online = useOnline(); return online ? null : <OfflineBanner>{t('shell.offline-here')}</OfflineBanner>; }
export function Body({ children, paddingTop = 6, contentStyle, scrollRef }: BodyProps) {
  const { route } = useShell(), bars = !route || ROUTES[route].bottomBar, bottom = useBottomSpace();
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView ref={scrollRef} testID="v6-body" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }}
    contentContainerStyle={[{ paddingTop, paddingHorizontal: 16, paddingBottom: 22 + (bars ? 0 : bottom) }, contentStyle]}><TextSize>{bars ? <OutboxNotice /> : <HereOffline />}{children}</TextSize></ScrollView></KeyboardAvoidingView>;
}
function Bottom() { const { route, tab } = useShell(); return route && ROUTES[route].bottomBar ? <BottomBar tab={ROUTES[route].tab} onTab={tab} /> : null; }
/** Its usual top, or V6's title of a screen that could not load. V6 has no Back there; a screen without the bottom bar keeps it, or there would be no way out. */
function Framed({ top, body }: { top: React.ReactNode; body: BodyProps }) {
  const shell = useShell(), { t } = useLook(), [failed, tell] = useState(false), value = useMemo(() => ({ failed, tell }), [failed]);
  return <ScreenFailed.Provider value={value}><View style={{ flex: 1 }}>{failed ? <TitleBar title={t('shell.error-screen')} onBack={shell.route && ROUTES[shell.route].bottomBar ? undefined : shell.back} /> : top}<Body {...body} /><Bottom /></View></ScreenFailed.Provider>;
}
/** Today, Classes, Students and Feedback. */
export function TabScreen(props: BodyProps) {
  const { go, waiting, route } = useShell(), timeZone = useAuth().academy?.timezone, tab = (route && ROUTES[route].tab) || 'today', name = useLook().t(`common.${tab}`);
  // Named by its tab also while it is loading, before its own title is there; a screen that could not load is named by that title instead.
  return <Framed top={<>{tab === 'today' ? <UnseenHeading name={name} /> : <ScreenName name={name} />}<TopBar timeZone={timeZone} waiting={waiting} onBell={() => go('notif')} onMenu={() => go('menu')} /></>} body={props} />;
}
/** Every screen with a title. `back={false}`: no Back button. */
export function Page({ title, sub, back = true, ...body }: BodyProps & { title: string; sub?: string; back?: boolean }) {
  const shell = useShell(), { t } = useLook();
  return <Framed top={<TitleBar title={title} names={shell.route === 'menu' ? t('common.menu') : undefined} sub={sub} onBack={back ? shell.back : undefined} />} body={body} />;
}
/** Building, Make it yours, Sent: no bar at all, only the phone's own clock row. */
export function FullScreen(props: BodyProps) { const top = useTopSpace(); return <View style={{ flex: 1, paddingTop: Math.max(top, STATUS_BAR) }}><HeadingLevel.Provider value={1}><Body {...props} /></HeadingLevel.Provider></View>; }
