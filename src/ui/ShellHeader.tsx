import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { BrandLogo } from './BrandLogo';
import { PrototypeIcon } from './PrototypeIcon';
import { prototypeColors as c } from './prototypeTheme';

// ONB-R16: ONE header for every screen: logo slot + "Coach Plus" wordmark at one size and place, Back arrow on inner screens.
// The founder supplies the logo file later: pass it as `logo` (any element, e.g. an <Image>); until then the built-in mark shows.
// Do not pass onBack where the screen already has a "Back to ..." button, so a screen never shows two Backs.
export const TAGLINE = 'Your Coaching Partner and Ecosystem';
export const WORDMARK = 'Coach Plus';

type BrandProps = { logo?: React.ReactNode; name?: string; size?: number; parent?: boolean; subtitle?: React.ReactNode };
/** Logo + wordmark (+ optional second line). Shared by ShellHeader and the signed-in top bar so the brand never changes size or place. */
export function ShellBrand({ logo, name = WORDMARK, size = 36, parent = false, subtitle }: BrandProps) {
  return <View style={s.brandRow}>
    {logo ?? <BrandLogo size={size} parent={parent} />}
    <View style={s.who}><Text style={s.brand}>{name}</Text>{subtitle}</View>
  </View>;
}

export function ShellHeader({ onBack, backLabel = 'Back', tagline = false, ...brand }: BrandProps & { onBack?: () => void; backLabel?: string; tagline?: boolean }) {
  return <View testID="shell-header" style={s.bar}>
    {onBack ? <Pressable accessibilityRole="button" accessibilityLabel={backLabel} onPress={onBack} hitSlop={8} style={s.back}><PrototypeIcon name="back" size={22} color={c.white} /></Pressable> : <View style={s.backSpace} />}
    <View style={s.center}>
      <ShellBrand {...brand} />
      {tagline && <Text style={s.tagline}>{TAGLINE}</Text>}
    </View>
    <View style={s.backSpace} />
  </View>;
}
const s = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 48 },
  center: { flex: 1, alignItems: 'center', gap: 4 },
  back: { width: 44, height: 44, borderRadius: 14, backgroundColor: c.raised, alignItems: 'center', justifyContent: 'center' },
  backSpace: { width: 44, height: 44 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  who: { minWidth: 0 },
  brand: { color: c.white, fontSize: 22, lineHeight: 26, fontWeight: '800', letterSpacing: -0.4 },
  tagline: { color: c.muted, fontSize: 12.5, lineHeight: 17, textAlign: 'center' },
});
