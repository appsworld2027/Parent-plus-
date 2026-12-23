// V6-SCR-02 Create account, and Sign in in the same look (V6 draws no sign-in screen, so it borrows this one). Looks only: AuthGate owns every rule and request.
import React, { useMemo } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { LOOK, createLibrary } from '../library';
import { Btn, FieldBox, Logo, STATUS_BAR, Stage, T, v6 } from '../ui/v6/kit';
import type { BlurLike } from './passwordReveal';

export type AccountFormProps = {
  mode: 'signup' | 'login'; email: string; password: string; confirm: string; onEmail: (v: string) => void; onPassword: (v: string) => void; onConfirm: (v: string) => void;
  errors: { email?: string; password?: string; confirm?: string }; failure: string; message: string; busy: boolean; google: boolean;
  reveal: boolean; onReveal: () => void; onRevealPressIn: () => void; onFieldBlur: (e?: BlurLike) => void;
  onSubmit: () => void; onGoogle: () => void; onSwitch: () => void; onForgot: () => void; onBack: () => void; onParent: () => void; extra?: React.ReactNode;
};
const theme = LOOK.themes.find(t => t.id === LOOK.fallback.theme)!;

function Pill({ title, on = false, onPress, name }: { title: string; on?: boolean; onPress?: () => void; name?: string }) {
  const box = { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 12, borderWidth: 1, borderColor: on ? v6.main : v6.line, backgroundColor: v6.chip };
  const text = <T size={12.5} weight={600} color={on ? v6.main : v6.ink}>{title}</T>;
  return onPress ? <Pressable accessibilityRole="button" accessibilityLabel={name ?? title} hitSlop={6} onPress={onPress} style={box}>{text}</Pressable> : <View aria-current="page" style={box}>{text}</View>;
}
export function AccountForm(p: AccountFormProps) {
  const lib = useMemo(() => createLibrary({ subject: 'drawing', subjectName: 'Drawing' }), []);
  const signup = p.mode === 'signup', secret = { secureTextEntry: !p.reveal, autoCapitalize: 'none' as const, autoCorrect: false, maxLength: 1024, editable: !p.busy, onSubmitEditing: p.onSubmit, onBlur: (e: unknown) => p.onFieldBlur(e as BlurLike) };
  const show = <Pressable accessibilityRole="button" accessibilityLabel={p.reveal ? 'Hide password' : 'Show password'} hitSlop={12} onPressIn={p.onRevealPressIn} onPress={p.onReveal} style={{ position: 'absolute', right: 10, top: 9 }}><T size={12} color={v6.muted}>{p.reveal ? 'Hide' : lib.text('auth.show')}</T></Pressable>;
  return <Stage testID="v6-account" glow={theme.colors.glow} base={theme.colors.base}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: STATUS_BAR + 8, paddingHorizontal: 16, paddingBottom: 22 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, marginBottom: 14 }}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back" hitSlop={8} onPress={p.onBack} style={{ paddingVertical: 4, paddingHorizontal: 10 }}><T size={22}>‹</T></Pressable>
        <View style={{ flexDirection: 'row', gap: 8 }}><Pill on title={lib.text('auth.sign-up-as-a-coach')} /><Pill title={lib.text('common.parent')} name="Sign up as a Parent" onPress={p.onParent} /></View>
      </View>
      <View style={{ alignItems: 'center', marginBottom: 16 }}><Logo size={30} /><T size={13} color={v6.muted} accessibilityRole="header" style={{ marginTop: 4 }}>{lib.text(signup ? 'auth.create-your-account' : 'auth.sign-in')}</T></View>
      <View style={{ gap: 10 }}>
        <FieldBox label={lib.text('auth.email')} placeholder={lib.text('auth.you-example-com')} value={p.email} onChangeText={p.onEmail} error={p.errors.email} autoComplete="email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={320} editable={!p.busy} onSubmitEditing={p.onSubmit} />
        <FieldBox label={lib.text('auth.password')} placeholder={signup ? lib.text('auth.at-least-8-characters') : undefined} value={p.password} onChangeText={p.onPassword} error={p.errors.password} autoComplete={signup ? 'new-password' : 'current-password'} {...secret} side={show} />
        {signup && <FieldBox label={lib.text('auth.confirm-password')} placeholder={lib.text('auth.type-it-again')} value={p.confirm} onChangeText={p.onConfirm} error={p.errors.confirm} autoComplete="new-password" {...secret} />}
      </View>
      {!signup && <Pressable accessibilityRole="button" accessibilityLabel="Forgot password?" hitSlop={8} disabled={p.busy} onPress={p.onForgot} style={{ alignSelf: 'flex-end', marginTop: 10 }}><T size={13} weight={700} color={v6.main}>Forgot password?</T></Pressable>}
      {!!p.failure && <T accessibilityRole="alert" size={13} weight={600} color={v6.bad} style={{ marginTop: 12 }}>{p.failure}</T>}
      {!!p.message && <T role="status" size={13} color={v6.good} style={{ marginTop: 12 }}>{p.message}</T>}
      {p.extra}
      <Btn kind="main" title={p.busy ? 'Please wait…' : lib.text(signup ? 'auth.create-account' : 'auth.sign-in')} disabled={p.busy} onPress={p.onSubmit} style={{ marginTop: 20 }} />
      {p.google && <><T size={13} color={v6.muted} style={{ textAlign: 'center', marginVertical: 12 }}>{lib.text('auth.or')}</T><Btn title={signup ? lib.text('auth.sign-up-with-google') : 'Continue with Google'} disabled={p.busy} onPress={p.onGoogle} /></>}
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 3.4, marginTop: 16 }}>
        {signup && <T size={13} color={v6.muted}>{lib.text('auth.already-have-an-account')}</T>}
        <Pressable accessibilityRole="button" hitSlop={12} disabled={p.busy} onPress={p.onSwitch}><T size={13} weight={700} color={v6.main}>{lib.text(signup ? 'auth.sign-in' : 'auth.create-account')}</T></Pressable>
      </View>
    </ScrollView></KeyboardAvoidingView>
  </Stage>;
}
