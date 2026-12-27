import React from 'react';
import { Linking, Platform, Pressable, StyleSheet } from 'react-native';
import { Text } from './Typography';
import { prototypeColors as c } from './prototypeTheme';
import { diagnosticBuild } from '../version';
import { supportMailto } from '../support/mailto';

// ONB-R19: every Support link opens an e-mail to SUPPORT_EMAIL with the app version, platform and screen filled in
// (never passwords or child data; see src/support/mailto.ts).
export function supportHref(screen: string): string { return supportMailto({ version: diagnosticBuild, platform: Platform.OS, screen }); }
export function SupportLink({ screen, label = 'Contact support', parent = false }: { screen: string; label?: string; parent?: boolean }) {
  return <Pressable accessibilityRole="link" accessibilityLabel={label} testID="support-link" hitSlop={8} onPress={() => { void Linking.openURL(supportHref(screen)).catch(() => undefined); }}
    {...(Platform.OS === 'web' ? ({ href: supportHref(screen) } as object) : {})} style={s.link}>
    <Text style={[s.text, parent && s.parent]}>{label}</Text>
  </Pressable>;
}
const s = StyleSheet.create({ link: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 }, text: { color: c.sky, fontSize: 12.5, fontWeight: '700', textDecorationLine: 'underline' }, parent: {} });
