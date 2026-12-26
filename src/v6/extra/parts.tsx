// Small pieces the undrawn screens share (V6-XSC rows, 05-DECISIONS ruling 3). Sizes and colours are the V6 parts' own.
import React from 'react';
import { Linking, Platform, ScrollView, View } from 'react-native';
import { Logo, Stage, T, Tap, useTopSpace } from '../../ui/v6/kit';
import { TextSize, useLook } from '../../ui/v6/look';
import { Shimmer } from '../../ui/v6/states';
import { supportHref } from '../../ui/SupportLink';

/** A card of a page that is still being read: V6's grey block, not the word (QA-DEF-13852). The page itself is there, so its title bar stays as it is. */
export function Reading({ top = 6 }: { top?: number }) { const { t } = useLook(); return <View testID="v6-reading" accessible accessibilityRole="progressbar" accessibilityLabel={t('shell.loading')} style={{ marginTop: top }}><Shimmer /></View>; }
/** The title of a card that a screen reader can jump to: V6's card title. */
export function CardTitle({ children }: React.PropsWithChildren) { return <T accessibilityRole="header" size={17} weight={700} line={1.2} track={-0.01}>{children}</T>; }
/** For a small button: at Small text it would answer in 43 points, one short of the 44 every control needs. */
export const SMALL = { minHeight: 34 } as const;
/** What just happened, in words, read aloud when it appears. */
export function Outcome({ children, top = 8 }: React.PropsWithChildren<{ top?: number }>) { const { c } = useLook(); return <T accessibilityRole="alert" size={13} color={c.soft} style={{ marginTop: top }}>{children}</T>; }
/** Opens an e-mail to support with the app version, the platform and the screen filled in, as the earlier link does (ONB-R19). */
export function SupportMail({ screen, top = 4 }: { screen: string; top?: number }) {
  const { t, c } = useLook(), href = supportHref(screen);
  return <View style={{ alignItems: 'center', marginTop: top }}><Tap reach={{ top: 4, right: 0, bottom: 4, left: 0 }} accessibilityRole="link" accessibilityLabel={t('auth.contact-support')} testID="support-link" {...(Platform.OS === 'web' ? ({ href } as object) : {})}
    onPress={() => { void Linking.openURL(href).catch(() => undefined); }} style={{ minHeight: 36, justifyContent: 'center', paddingHorizontal: 12 }}><T size={13} weight={700} color={c.main} style={{ textDecorationLine: 'underline' }}>{t('auth.contact-support')}</T></Tap></View>;
}
/** A page outside the app's own frame (no connection, no access yet, a crash): the coach's background, the logo and one title, as on the sign-in pages. */
export function PlainPage({ testID, title, onBack, over, children }: React.PropsWithChildren<{ testID: string; title?: string; onBack?: () => void; /** Lies over the page: the messages at the bottom. */ over?: React.ReactNode }>) {
  const { t, c } = useLook(), top = useTopSpace();
  return <Stage testID={testID} glow={c.glow} base={c.base}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: top + 8, paddingHorizontal: 16, paddingBottom: 22 }}>
    <View style={{ minHeight: 46.8, justifyContent: 'center', alignItems: 'flex-start', marginTop: 2, marginBottom: 10 }}>{onBack && <Tap reach={{ top: 4, right: 9, bottom: 4, left: 9 }} accessibilityLabel={t('common.back')} onPress={onBack} style={{ paddingVertical: 4, paddingHorizontal: 10 }}><T size={22}>‹</T></Tap>}</View>
    <TextSize><View style={{ alignItems: 'center', marginBottom: 8 }}><Logo alone size={30} />{!!title && <T accessibilityRole="header" size={17} weight={700} track={-0.01} line={1.24} style={{ marginTop: 14, textAlign: 'center' }}>{title}</T>}</View>{children}</TextSize>
  </ScrollView>{over}</Stage>;
}
/** One of several choices whose spoken name says more than its words ("Batch Beginners"). Drawn as V6's chip, with a tick when chosen so that colour is not the only sign. */
export function Choice({ role, label, title, on, onPress }: { role: 'radio' | 'checkbox'; label: string; title: string; on: boolean; onPress: () => void }) {
  const { c } = useLook();
  return <Tap reach={{ top: 6, right: 4, bottom: 6, left: 4 }} accessibilityRole={role} accessibilityLabel={label} accessibilityState={{ checked: on }} aria-checked={on} onPress={onPress}
    style={{ minHeight: 36, justifyContent: 'center', paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: on ? 'transparent' : c.line, backgroundColor: on ? c.accent : c.chip }}><T size={12.5} weight={600} color={on ? c.onAccent : c.ink}>{on ? `✓ ${title}` : title}</T></Tap>;
}
