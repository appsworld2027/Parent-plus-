import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { coachColors as c } from './coachTheme';
import { SignOutButton } from '../auth/SignOutButton';

// FB16 (founder, 17 Dec 2026): a simple top-level Sign out at the foot of the main menu, on web and mobile. Settings and account keeps its own entry.
export function MenuSignOut({ exitPreview }: { exitPreview?: () => void }) {
  return <View style={s.wrap}>
    <Text accessibilityRole="header" style={s.heading}>Account</Text>
    {exitPreview
      ? <Pressable accessibilityRole="button" onPress={exitPreview} style={s.button}><Text style={s.label}>Return to sign in</Text></Pressable>
      : <SignOutButton />}
  </View>;
}
const s = StyleSheet.create({
  wrap: { gap: 10, marginTop: 8 },
  heading: { color: c.white, fontSize: 16, fontWeight: '800' },
  button: { backgroundColor: c.raised, minHeight: 44, padding: 13, borderRadius: 14, alignItems: 'center' },
  label: { color: c.white, fontSize: 13.5, fontWeight: '800' },
});
