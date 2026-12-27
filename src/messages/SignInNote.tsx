import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { supabase } from '../auth/client';

// ONB-R20: what a message area shows when nobody is signed in or the session was refused. Retrying cannot help, so there is no Try again and no
// "unauthorized" wording; Sign in ends this device's session, which sends the person to the Sign in screen (the same path the app uses for a rejected session).
export const SIGN_IN_LINE = 'Sign in to see your messages.';
export function signInAgain(): void { try { void supabase?.auth.signOut({ scope: 'local' }); } catch { /* nothing to sign out of */ } }
export function SignInNote({ onSignIn = signInAgain, color }: { onSignIn?: () => void; color?: string }) {
  return <>
    <Text accessibilityRole="alert" style={[s.line, color ? { color } : null]}>{SIGN_IN_LINE}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Sign in" onPress={onSignIn} style={[s.btn, color ? { borderColor: color } : null]}><Text style={[s.btnText, color ? { color } : null]}>Sign in</Text></Pressable>
  </>;
}
const s = StyleSheet.create({ line: { color: c.text, opacity: 0.7, marginTop: 4 }, btn: { borderWidth: 1, borderColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.text, fontWeight: '700' } });
