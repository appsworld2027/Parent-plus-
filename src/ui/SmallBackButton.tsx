import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from './Typography';
import { prototypeColors as c } from './prototypeTheme';

/** FB18: small top-left back arrow just below the status bar. */
export function SmallBackButton({ onPress, label = 'Back' }: { onPress: () => void; label?: string }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={s.btn}><Text style={s.arrow}>←</Text></Pressable>;
}
const s = StyleSheet.create({
  btn: { width: 44, height: 44, minWidth: 44, minHeight: 44, alignItems: 'flex-start', justifyContent: 'center', alignSelf: 'flex-start', marginTop: 4 },
  arrow: { fontSize: 20, color: c.white },
});
