// Small pieces the undrawn screens share (V6-XSC rows, 05-DECISIONS ruling 3). Sizes and colours are the V6 parts' own.
import React from 'react';
import { Linking, Platform, View } from 'react-native';
import { T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { supportHref } from '../../ui/SupportLink';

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
