// The top bar and the bottom bar (V6-R-01, V6-R-02). Pure: src/v6/shell/Frame.tsx connects them.
import React, { useEffect, useState } from 'react';
import { Platform, Pressable, View, useWindowDimensions, type ViewStyle } from 'react-native';
import { Logo, T, Tap, useBottomSpace, useRoom, useTopSpace } from './kit';
import { v6Date } from './dates';
import { useLook } from './look';

/** Today's date, still right when the app stays open past midnight. */
function useNow(): Date { const [now, setNow] = useState(() => new Date()); useEffect(() => { const t = setInterval(() => setNow(new Date()), 30_000); return () => clearInterval(t); }, []); return now; }

const AROUND = { top: 4, right: 4, bottom: 4, left: 4 };
export function TopBar({ timeZone, waiting, onBell, onMenu, now: fixed }: { timeZone?: string; waiting: boolean; onBell: () => void; onMenu: () => void; now?: Date }) {
  const { c, t } = useLook(), top = useTopSpace(), { width } = useWindowDimensions(), live = useNow(), now = fixed ?? live, room = useRoom('100%');
  const round: ViewStyle = { width: 38, height: 38, borderRadius: 19, backgroundColor: c.chip, alignItems: 'center', justifyContent: 'center' };
  // Narrower phones have less room between the things (V6's 8), then none for the year, then none for the sign. "Wed, 30 Dec" is the widest day.
  const date = v6Date(now, { timeZone, year: width >= 375 }), gap = width < 380 ? 6 : 8;
  return <View testID="v6-topbar" style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap, paddingTop: top + 10, paddingHorizontal: 16, paddingBottom: 6 }}>
    <View style={[{ flex: 1 }, room]}><Logo /></View><T size={12} color={c.date} numberOfLines={1}>{width < 350 ? date : `📅 ${date}`}</T>
    <Tap accessibilityLabel={t('common.notifications')} accessibilityHint={waiting ? t('shell.something-waits') : undefined} reach={AROUND} onPress={onBell} style={round}><T size={16}>🔔</T>{waiting && <View testID="v6-bell-dot" style={{ position: 'absolute', top: 7, right: 8, width: 8, height: 8, borderRadius: 4, backgroundColor: c.dot }} />}</Tap>
    <Tap accessibilityLabel={t('common.menu')} reach={{ ...AROUND, left: 3 }} onPress={onMenu} style={round}><T size={20}>☰</T></Tap>
  </View>;
}
const TAB_ITEMS = [['today', '🏠', 'common.today'], ['classes', '📅', 'common.classes'], ['students', '👥', 'common.students'], ['feedback', '💬', 'common.feedback']] as const;
export type BarTab = typeof TAB_ITEMS[number][0];
export function BottomBar({ tab, onTab }: { tab: BarTab | null; onTab: (tab: BarTab) => void }) {
  const { c, t } = useLook(), bottom = useBottomSpace(), room = useRoom();
  return <View testID="v6-bottombar" role="navigation" accessibilityLabel={t('common.main')} style={[{ flexDirection: 'row', flexWrap: 'wrap', paddingTop: 6, paddingHorizontal: 8, paddingBottom: Math.max(12, bottom), borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.nav }, Platform.OS === 'web' && { backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)' } as ViewStyle]}>
    {TAB_ITEMS.map(([id, icon, name]) => { const on = id === tab;
      return <Pressable key={id} accessibilityRole="button" aria-current={on ? 'page' : undefined} accessibilityState={{ selected: on }} onPress={() => onTab(id)} style={[{ flex: 1, alignItems: 'center', gap: 3, paddingVertical: 6 }, room]}>
        <T size={19} weight={on ? 700 : 400} color={on ? c.main : c.muted} aria-hidden>{icon}</T><T size={11} weight={on ? 700 : 400} color={on ? c.main : c.muted}>{t(name)}</T>
        {on && <View style={{ position: 'absolute', bottom: -2, width: 34, height: 3, borderRadius: 3, backgroundColor: c.main }} />}</Pressable>; })}
  </View>;
}
