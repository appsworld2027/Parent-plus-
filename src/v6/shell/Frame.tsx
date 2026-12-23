// The three frames of V6: a tab screen, an inner page, and a full screen without bars. Body scrolls and carries the coach's text size.
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, type ViewStyle } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { BottomBar, TopBar } from '../../ui/v6/bars';
import { STATUS_BAR, TitleBar, useBottomSpace, useTopSpace } from '../../ui/v6/kit';
import { TextSize, useLook } from '../../ui/v6/look';
import { HeadingLevel, UnseenHeading, useScreenName } from '../../ui/v6/place';
import { OfflineBanner } from '../../ui/v6/states';
import { useOnline } from '../../ui/useOnline';
import { useShell } from './context';
import { ROUTES } from './routes';

type BodyProps = React.PropsWithChildren<{ /** V6's 6, unless the screen starts lower. */ paddingTop?: number; contentStyle?: ViewStyle; scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>> }>;
export function Body({ children, paddingTop = 6, contentStyle, scrollRef }: BodyProps) {
  const { route } = useShell(), online = useOnline(), bars = !route || ROUTES[route].bottomBar, bottom = useBottomSpace();
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView ref={scrollRef} testID="v6-body" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }}
    contentContainerStyle={[{ paddingTop, paddingHorizontal: 16, paddingBottom: 22 + (bars ? 0 : bottom) }, contentStyle]}><TextSize>{!online && <OfflineBanner saves={bars} />}{children}</TextSize></ScrollView></KeyboardAvoidingView>;
}
function Bottom() { const { route, tab } = useShell(); return route && ROUTES[route].bottomBar ? <BottomBar tab={ROUTES[route].tab} onTab={tab} /> : null; }
/** Today, Classes, Students and Feedback. */
export function TabScreen(props: BodyProps) {
  const { go, waiting, route } = useShell(), timeZone = useAuth().academy?.timezone, tab = (route && ROUTES[route].tab) || 'today', name = useLook().t(`common.${tab}`);
  useScreenName(name); // also while it is loading, before its own title is there
  return <View style={{ flex: 1 }}>{tab === 'today' && <UnseenHeading name={name} />}<TopBar timeZone={timeZone} waiting={waiting} onBell={() => go('notif')} onMenu={() => go('menu')} /><Body {...props} /><Bottom /></View>;
}
/** Every screen with a title. `back={false}`: no Back button. */
export function Page({ title, sub, back = true, ...body }: BodyProps & { title: string; sub?: string; back?: boolean }) {
  const shell = useShell(), { t } = useLook();
  return <View style={{ flex: 1 }}><TitleBar title={title} names={shell.route === 'menu' ? t('common.menu') : undefined} sub={sub} onBack={back ? shell.back : undefined} /><Body {...body} /><Bottom /></View>;
}
/** Building, Make it yours, Sent: no bar at all, only the phone's own clock row. */
export function FullScreen(props: BodyProps) { const top = useTopSpace(); return <View style={{ flex: 1, paddingTop: Math.max(top, STATUS_BAR) }}><HeadingLevel.Provider value={1}><Body {...props} /></HeadingLevel.Provider></View>; }
