import React, { useContext } from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { Text } from './Typography';
import { prototypeColors as c } from './prototypeTheme';

// ONB A7: full-width primary action pinned to the bottom: 48 px, soft blur, hairline top edge, disabled until the step is valid.
// Safe-area aware: padding below the button grows by the device's bottom inset (home indicator). Place it as the last child of the screen.
export const ACTION_HEIGHT = 48;
export function StickyActionBar({ valid, onPress, label = 'Continue', busy = false, testID = 'sticky-action' }: { valid: boolean; onPress: () => void; label?: string; busy?: boolean; testID?: string }) {
  const insets = useContext(SafeAreaInsetsContext);
  const off = !valid || busy;
  return <View testID="sticky-action-bar" style={[s.bar, { paddingBottom: 12 + (insets?.bottom ?? 0) }]}>
    <Pressable testID={testID} accessibilityRole="button" accessibilityLabel={busy ? 'Please wait' : label} accessibilityState={{ disabled: off, busy }} aria-disabled={off} disabled={off} onPress={onPress} style={[s.button, off && s.off]}>
      <Text style={s.label}>{busy ? 'Please wait…' : label}</Text>
    </Pressable>
  </View>;
}
const s = StyleSheet.create({
  bar: {
    paddingTop: 10, paddingHorizontal: 16, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: c.border, backgroundColor: 'rgba(20,32,48,0.82)',
    ...(Platform.OS === 'web' ? ({ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)', position: 'sticky', bottom: 0 } as object) : {}),
  },
  button: { minHeight: ACTION_HEIGHT, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: c.white, alignSelf: 'stretch' },
  off: { opacity: 0.45 },
  label: { color: c.black, fontSize: 15, fontWeight: '800' },
});
