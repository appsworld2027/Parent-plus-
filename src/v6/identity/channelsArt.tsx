// The signs of WhatsApp, Instagram and Facebook and the three small previews on Share your page (CHG-19), in each app's own colours as V6.5 draws them. Pictures only: nothing here opens anything.
import React from 'react';
import { View, type ViewStyle } from 'react-native';
import Svg, { Circle, Path, Rect, SvgXml } from 'react-native-svg';
import { T } from '../../ui/v6/kit';
import { CoachAvatar, CoachCover } from '../../ui/v6/pictures';
import { useLook } from '../shell';
import type { Facts } from './useFacts';

export type App = 'whatsapp' | 'instagram' | 'facebook';
export function Sign({ app }: { app: App }) {
  const { c } = useLook(), back = { whatsapp: c.whatsapp, instagram: c.instagram, facebook: c.facebook }[app];
  return <View aria-hidden style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: back, alignItems: 'center', justifyContent: 'center' }}><Svg viewBox="0 0 24 24" width={13} height={13}>
    {app === 'whatsapp' ? <Path fill={c.white} d="M12 2a10 10 0 0 0-8.600 15.100L2 22l5-1.300A10 10 0 1 0 12 2zm5.200 13.900c-.2.600-1.300 1.200-1.800 1.200-.5.100-1 .200-3.300-.700-2.800-1.100-4.600-4-4.700-4.200-.1-.2-1.100-1.500-1.100-2.800s.7-2 1-2.300c.2-.3.500-.3.700-.3h.5c.2 0 .4 0 .6.500l.8 1.900c.1.200.1.400 0 .500l-.4.600c-.1.200-.3.300-.1.600.2.300.8 1.300 1.700 2.100 1.200 1 2.100 1.300 2.400 1.500.3.100.4.100.6-.1l.8-1c.2-.3.400-.2.600-.1l1.800.9c.3.100.5.200.5.300.1.200.1.700-.1 1.300z" />
      : app === 'facebook' ? <Path fill={c.white} d="M14 8h3V4h-3c-2.800 0-5 2.200-5 5v2H6v4h3v7h4v-7h3l1-4h-4V9c0-.6.4-1 1-1z" />
      : <><Rect x={3} y={3} width={18} height={18} rx={5} fill="none" stroke={c.white} strokeWidth={2} /><Circle cx={12} cy={12} r={4.2} fill="none" stroke={c.white} strokeWidth={2} /><Circle cx={17.2} cy={6.8} r={1.3} fill={c.white} /></>}
  </Svg></View>;
}
type Props = { facts: Facts; /** The app's own host, as each app shows it under a link. */ host: string; /** The page's code. */ code: string | null };
const small = { size: 10, line: 1.3 } as const, one = { numberOfLines: 1 } as const;
function Who({ facts, children, color }: { facts: Facts; children?: React.ReactNode; color: string }) {
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}><CoachAvatar size={22} soft /><View style={{ flex: 1, minWidth: 0 }}><T {...small} {...one} weight={700} color={color}>{facts.parentName}</T>{children}</View></View>;
}
const fill: ViewStyle = { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 };
export function Preview({ app, facts, host, code }: Props & { app: App }) {
  const { t, c } = useLook(), classes = t('pubshare.classes', { subject: facts.subject });
  if (app === 'whatsapp') return <View style={{ flex: 1, justifyContent: 'center', paddingVertical: 8, paddingHorizontal: 7, backgroundColor: c.chatBack, backgroundImage: c.chatDots, backgroundSize: '13px 13px' } as ViewStyle}>
    <View style={{ borderRadius: 11, borderBottomRightRadius: 3, padding: 4, backgroundColor: c.chatBubble, boxShadow: c.chatShadow }}>
      <View style={{ borderRadius: 8, overflow: 'hidden', backgroundColor: c.chatLink }}><CoachCover wide={112} style={{ height: 74 }} /><View style={{ paddingTop: 4, paddingHorizontal: 6, paddingBottom: 5 }}><T {...small} {...one} weight={700} color={c.postInk}>{facts.parentName}</T><T {...small} {...one} color={c.postInk}>{classes}</T><T {...small} {...one} color={c.chatQuiet}>{host}</T></View></View>
      <T {...small} color={c.postInk} style={{ paddingTop: 5, paddingHorizontal: 4 }}>{t('pubshare.whatsapp-text')}</T>
      <T testID="v6-chat-time" size={9} line={1.3} color={c.chatQuiet} style={{ textAlign: 'right', paddingTop: 1, paddingHorizontal: 3 }}>{'9:41 '}<T size={9} line={1.3} color={c.chatTick}>✓✓</T></T></View></View>;
  if (app === 'instagram') return <View style={{ flex: 1, justifyContent: 'space-between', padding: 8 }}>
    <CoachCover wide={112} style={fill} /><View style={[fill, { backgroundImage: c.storyShade } as ViewStyle]} />
    <View><View style={{ flexDirection: 'row', gap: 3, marginBottom: 7 }}>{[0, 1, 2].map(i => <View key={i} style={{ flex: 1, height: 2, borderRadius: 2, backgroundColor: i ? c.storyBar : c.white }} />)}</View><Who facts={facts} color={c.white} /></View>
    <View><T size={15} line={1.1} weight={800} track={-0.02} color={c.white} style={{ marginBottom: 6 }}>{`${t('creative.join')} ${classes}`}</T>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><View testID="v6-code" style={{ width: 36, height: 36, borderRadius: 5, padding: 2, backgroundColor: c.white }}>{!!code && <SvgXml xml={code} width={32} height={32} />}</View><T {...small} color={c.white} style={{ flex: 1 }}>{t('pubshare.scan-to-see')}</T></View></View></View>;
  const sign = (d: string) => <Svg viewBox="0 0 24 24" width={14} height={14}><Path d={d} fill="none" stroke={c.postQuiet} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" /></Svg>;
  return <View style={{ flex: 1, backgroundColor: c.white }}><View style={{ paddingTop: 8, paddingHorizontal: 7, paddingBottom: 5 }}><Who facts={facts} color={c.postInk}><T size={9} line={1.3} {...one} color={c.postQuiet}>{t('pubshare.just-now')}</T></Who></View>
    <T {...small} color={c.postInk} style={{ paddingHorizontal: 7, paddingBottom: 6 }}>{t('pubshare.facebook-text')}</T><CoachCover wide={112} style={{ flex: 1, minHeight: 0 }} />
    <View style={{ paddingTop: 4, paddingHorizontal: 7, paddingBottom: 5, backgroundColor: c.postLink }}><T size={9} line={1.3} {...one} color={c.postQuiet}>{host}</T><T {...small} {...one} weight={700} color={c.postInk}>{classes}</T></View>
    <View style={{ flexDirection: 'row', justifyContent: 'space-around', paddingVertical: 6 }}>{sign('M7 11v9H4v-9zM7 11l4-8c2 0 3 1 2.5 3L13 9h6l-1.5 11H7')}{sign('M4 5h16v11H10l-5 4v-4H4z')}{sign('M13 5l7 7-7 7v-4c-5 0-8 1-10 4 1-6 4-9 10-10z')}</View></View>;
}
