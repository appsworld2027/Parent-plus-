// Pieces the three screens behind a student share: the safety card, Families and Enrolments.
import React, { useEffect, useRef } from 'react';
import { BackHandler, View, type ScrollView } from 'react-native';
import { BottomBar } from '../../ui/v6/bars';
import { T, TitleBar } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Banner } from '../../ui/v6/parts';
import { Body } from '../shell/Frame';
import { useShell } from '../shell/context';

/** `leave`: asked before the coach goes anywhere else, also by a tab. The phone's own Back button does what Back does, before the shell hears it. */
export function Framed({ testID, title, sub, onBack, leave = go => go(), scrollRef, children }: React.PropsWithChildren<{ testID: string; title: string; sub?: string; onBack: () => void; leave?: (go: () => void) => void; scrollRef?: React.Ref<React.ComponentRef<typeof ScrollView>> }>) {
  const shell = useShell(), back = useRef(() => {}); back.current = () => leave(onBack);
  useEffect(() => { const sub = BackHandler.addEventListener('hardwareBackPress', () => { back.current(); return true; }); return () => sub.remove(); }, []);
  return <View testID={testID} style={{ flex: 1 }}><TitleBar title={title} sub={sub} onBack={() => leave(onBack)} /><Body scrollRef={scrollRef}>{children}</Body><BottomBar tab={null} onTab={tab => leave(() => shell.tab(tab))} /></View>;
}
/** Something went wrong or needs care: read aloud at once. */
export function Alert({ children }: { children: string }) { return <View accessibilityRole="alert"><Banner>{children}</Banner></View>; }
/** A state in a word or a number, the shape of V6's Chip. */
export function Tag({ label, tone = 'plain' }: { label: string; tone?: 'good' | 'warn' | 'plain' }) {
  const { c } = useLook(), ink = { good: c.good, warn: c.warn, plain: c.ink }[tone];
  return <View style={{ paddingVertical: 5, paddingHorizontal: 11, borderRadius: 999, borderWidth: 1, borderColor: tone === 'plain' ? c.line : ink, backgroundColor: { good: c.goodSoft, warn: c.warnSoft, plain: c.chip }[tone] }}><T size={12.5} weight={600} color={ink}>{label}</T></View>;
}
