// The three frames of V6: a tab screen, an inner page, and a full screen without bars. Body scrolls and carries the coach's text size.
import React, { useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, type ViewStyle } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { BottomBar, TopBar } from '../../ui/v6/bars';
import { STATUS_BAR, TitleBar, useBottomSpace, useTopSpace } from '../../ui/v6/kit';
import { TextSize, useLook } from '../../ui/v6/look';
import { ScreenFailed, type Trouble } from '../../ui/v6/states';
import { OutboxNotice } from '../outbox/Notice';
import { useShell } from './context';
import { ROUTES } from './routes';

type BodyProps = React.PropsWithChildren<{ /** V6's 6, unless the screen starts lower. */ paddingTop?: number; contentStyle?: ViewStyle; scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>> }>;
export function Body({ children, paddingTop = 6, contentStyle, scrollRef }: BodyProps) {
  const { route } = useShell(), bars = !route || ROUTES[route].bottomBar, bottom = useBottomSpace();
  return <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView ref={scrollRef} testID="v6-body" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} style={{ flex: 1 }}
    contentContainerStyle={[{ paddingTop, paddingHorizontal: 16, paddingBottom: 22 + (bars ? 0 : bottom) }, contentStyle]}><TextSize>{bars && <OutboxNotice />}{children}</TextSize></ScrollView></KeyboardAvoidingView>;
}
function Bottom() { const { route, tab } = useShell(); return route && ROUTES[route].bottomBar ? <BottomBar tab={ROUTES[route].tab} onTab={tab} /> : null; }
function LogoBar() {
  const { go, waiting } = useShell(), timeZone = useAuth().academy?.timezone;
  return <TopBar timeZone={timeZone} waiting={waiting} onBell={() => go('notif')} onMenu={() => go('menu')} />;
}
/** Its usual top, or V6's own: the title of a screen that could not load, the logo bar of one that is loading. V6 has no Back there; a screen without the bottom bar
    keeps its title and Back, or there would be no way out, and so does the menu, which V6 never shows loading. */
function Framed({ top, body }: { top: React.ReactNode; body: BodyProps }) {
  const shell = useShell(), { t } = useLook(), [state, tell] = useState<Trouble>(null), value = useMemo(() => ({ state, tell }), [state]), bars = !!shell.route && ROUTES[shell.route].bottomBar;
  const own = state === 'failed' || (state === 'loading' && bars && shell.route !== 'menu');
  return <ScreenFailed.Provider value={value}><View style={{ flex: 1 }}>{!own ? top : state === 'loading' ? <LogoBar /> : <TitleBar title={t('shell.error-screen')} onBack={bars ? undefined : shell.back} />}<Body {...body} {...own && { paddingTop: undefined }} /><Bottom /></View></ScreenFailed.Provider>;
}
/** Today, Classes, Students and Feedback. */
export function TabScreen(props: BodyProps) {
  return <Framed top={<LogoBar />} body={props} />;
}
/** Every screen with a title. `back={false}`: no Back button. */
export function Page({ title, sub, back = true, onBack, ...body }: BodyProps & { title: string; sub?: string; back?: boolean; /** Where Back goes when it is not the screen behind. */ onBack?: () => void }) {
  const shell = useShell();
  return <Framed top={<TitleBar title={title} sub={sub} onBack={back ? onBack ?? shell.back : undefined} />} body={body} />;
}
/** Building, Make it yours, Sent: no bar at all, only the phone's own clock row. */
export function FullScreen(props: BodyProps) { const top = useTopSpace(); return <View style={{ flex: 1, paddingTop: Math.max(top, STATUS_BAR) }}><Body {...props} /></View>; }
