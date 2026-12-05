import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from './Typography';
import { coachV4 as v4 } from './coachTheme';

// Prototype v4 'noconnect' view and the offline note. Honest by construction: this screen never shows an empty workspace,
// a success message or cached "caught up" state while the app cannot check the server.
type Props = { onRetry: () => void; onSignOut: () => void; retrying?: boolean; error?: string | null };

export function NoConnect({ onRetry, onSignOut, retrying = false, error = null }: Props) {
  return <View style={s.wrap}>
    <Text accessibilityRole="header" style={s.h1}>Let’s reconnect.</Text>
    <Text style={s.m}>Your workspace is not shown as empty while we cannot check it.</Text>
    {!!error && <Text accessibilityLiveRegion="polite" role="alert" style={s.err}>{error}</Text>}
    <Pressable accessibilityRole="button" accessibilityLabel="Retry" accessibilityState={{ disabled: retrying }} aria-disabled={retrying} disabled={retrying} onPress={onRetry} style={[s.btn, s.primary, retrying && s.off]}>
      <Text style={s.primaryText}>{retrying ? 'Retrying…' : 'Retry'}</Text>
    </Pressable>
    <Pressable accessibilityRole="button" accessibilityLabel="Sign out" onPress={onSignOut} style={[s.btn, s.secondary]}><Text style={s.secondaryText}>Sign out</Text></Pressable>
  </View>;
}

// Shown at the top of any screen while the device is offline (prototype: "You are offline. Saved data may be out of date...").
export function OfflineNote({ offline }: { offline: boolean }) {
  if (!offline) return null;
  return <View role="status" accessibilityLiveRegion="polite" style={s.note}><Text style={s.noteText}>You are offline. Saved data may be out of date. Changes are refused or kept as drafts.</Text></View>;
}

const s = StyleSheet.create({
  wrap: { paddingHorizontal: v4.space.gutter, paddingTop: 8 },
  h1: { color: v4.color.ink, fontSize: v4.size.h1, lineHeight: 31, fontWeight: '800', letterSpacing: -0.4, marginTop: 8 },
  m: { color: v4.color.mut, fontSize: v4.size.meta, marginTop: 4, marginBottom: 8 },
  err: { color: '#F1B9C7', fontSize: v4.size.meta, marginBottom: 8 },
  btn: { minHeight: v4.size.tap, borderRadius: v4.radius.button, alignItems: 'center', justifyContent: 'center', marginVertical: 4, paddingHorizontal: 14 },
  primary: { backgroundColor: '#ffffff' }, primaryText: { color: '#000000', fontSize: 12.5, fontWeight: '700' },
  secondary: { backgroundColor: v4.color.soft, borderWidth: 1, borderColor: v4.color.line }, secondaryText: { color: v4.color.ink, fontSize: 12.5, fontWeight: '700' },
  off: { opacity: 0.4 },
  note: { borderRadius: v4.radius.button, padding: 12, marginVertical: 8, backgroundColor: '#3d1c28', borderWidth: 1, borderColor: '#7a3249' },
  noteText: { color: v4.color.ink, fontSize: v4.size.meta },
});
