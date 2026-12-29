// V6-SCR-02 Create account, and Sign in in the same look (V6 draws no sign-in screen, so it borrows this one). Looks only: AuthGate owns every rule and request.
import React, { useMemo } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { LOOK, createLibrary, type Library } from '../library';
import { useLook } from '../ui/v6/look';
import { useFeedback } from '../ui/ActionFeedback';
import { SupportMail } from '../v6/extra/parts';
import { STEP, useBack } from '../ui/v6/back';
import { HereOffline } from '../ui/v6/states';
import { Toast } from '../ui/v6/Toast';
import { Btn, ErrorText, FieldBox, Logo, Stage, T, Tap, useTopSpace, v6, type ErrorWords } from '../ui/v6/kit';
import { splitReference } from './flows';
import type { BlurLike } from './passwordReveal';

export type AccountFormProps = {
  mode: 'signup' | 'login'; email: string; password: string; confirm: string; onEmail: (v: string) => void; onPassword: (v: string) => void; onConfirm: (v: string) => void;
  errors: { email?: string; password?: string; confirm?: string }; failure: string; message: string; busy: boolean; google: boolean; /** Google is simulated: V6's tag says so. */ googleTag?: boolean;
  reveal: boolean; onReveal: () => void; onRevealPressIn: () => void; onFieldBlur: (e?: BlurLike) => void;
  onSubmit: () => void; onGoogle: () => void; onSwitch: () => void; onForgot: () => void; onBack?: () => void; onNewLink?: () => void; onParent: () => void; extra?: React.ReactNode;
};
const theme = LOOK.themes.find(t => t.id === LOOK.fallback.theme)!;

function Pill({ title, on = false, onPress, name }: { title: string; on?: boolean; onPress?: () => void; name?: string }) {
  const box = { paddingVertical: 8, paddingHorizontal: 13, borderRadius: 12, borderWidth: 1, borderColor: on ? v6.main : v6.line, backgroundColor: v6.chip };
  const text = <T size={12.5} weight={600} color={on ? v6.main : v6.ink}>{title}</T>;
  return onPress ? <Tap reach={{ top: 6, right: 0, bottom: 6, left: 0 }} accessibilityLabel={name ?? title} onPress={onPress} style={box}>{text}</Tap> : <View aria-current="page" style={box}>{text}</View>;
}
/** The page every sign-in screen stands on: glow, keyboard room, a row for Back, the logo and the page's name. `large` is for a page whose name is a sentence of its own. */
export function AccountPage({ testID, place, lib, title, large = false, onBack, right, over, children }: { testID: string; /** See Stage. */ place?: string; lib: Library; title: string; large?: boolean; onBack?: () => void; right?: React.ReactNode; /** Lies over the page, such as a pop-up. */ over?: React.ReactNode; children: React.ReactNode }) {
  const topSpace = useTopSpace();
  useBack(STEP, onBack);
  return <Stage testID={testID} place={place} glow={theme.colors.glow} base={theme.colors.base}>
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}><ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: topSpace + 8, paddingHorizontal: 16, paddingBottom: 22 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', marginTop: 2, marginBottom: 10, paddingVertical: 4, marginHorizontal: -9, paddingHorizontal: 9, minHeight: 46.8 }}>
        {onBack ? <Tap reach={{ top: 4, right: 9, bottom: 4, left: 9 }} accessibilityLabel={lib.text('common.back')} onPress={onBack} style={{ paddingVertical: 4, paddingHorizontal: 10 }}><T size={22}>‹</T></Tap> : <View />}
        {right}
      </View>
      <View style={{ alignItems: 'center', marginBottom: large ? 8 : 16 }}><Logo alone size={30} />{large ? <T accessibilityRole="header" aria-level={1} size={17} weight={700} track={-0.01} line={1.24} style={{ marginTop: 14, textAlign: 'center' }}>{title}</T> : <T size={13} color={v6.muted} accessibilityRole="header" aria-level={1} style={{ marginTop: 4 }}>{title}</T>}</View>
      <HereOffline below={8} />{/* under the page's name, so nothing above it moves (QA-DEF-13367) */}
      {children}
    </ScrollView></KeyboardAvoidingView>
    {over}
  </Stage>;
}
/** An error keeps its support reference behind Details, in the library's words. */
export const errorWords = (lib: Library): ErrorWords => ({ details: lib.text('auth.details'), reference: code => lib.text('auth.reference-code', { code }) });
export const secretInput = (p: { reveal: boolean; busy: boolean; onSubmit: () => void; onFieldBlur: (e?: BlurLike) => void }) => ({ secureTextEntry: !p.reveal, autoCapitalize: 'none' as const, autoCorrect: false, maxLength: 1024, editable: !p.busy, onSubmitEditing: p.onSubmit, onBlur: (e: unknown) => p.onFieldBlur(e as BlurLike) });
export function ShowPassword({ lib, reveal, onReveal, onRevealPressIn }: { lib: Library; reveal: boolean; onReveal: () => void; onRevealPressIn: () => void }) {
  return <Tap reach={{ top: 10, right: 8, bottom: 18, left: 8 }} accessibilityLabel={lib.text(reveal ? 'auth.hide-password' : 'auth.show-password')} onPressIn={onRevealPressIn} onPress={onReveal} style={{ position: 'absolute', right: 10, top: 9 }}><T size={12} color={v6.muted}>{lib.text(reveal ? 'auth.hide' : 'auth.show')}</T></Tap>;
}
export function AccountForm(p: AccountFormProps) {
  const { lib: { release } } = useLook(), lib = useMemo(() => createLibrary({ subject: 'drawing', subjectName: 'Drawing', release }), [release]), words = errorWords(lib);
  // V6 draws no error; when the service or a link fails, the earlier form's way to support is offered. A wrong password or a typing mistake is not such a failure.
  const stuck = !!p.failure || !!p.extra || [p.errors.email, p.errors.password].some(e => !!e && !!splitReference(e).reference);
  // The pop-up is for what the form does not already say: a message written on the form is not repeated over it.
  const { notice } = useFeedback(), said = !!notice && [p.message, p.failure].includes(notice.message);
  const signup = p.mode === 'signup', secret = secretInput(p), show = <ShowPassword lib={lib} {...p} />;
  return <AccountPage over={!said && <Toast />} testID="v6-account" place={signup ? undefined : 'v6-sign-in'} lib={lib} title={lib.text(signup ? 'auth.create-your-account' : 'auth.sign-in')} onBack={p.onBack}
    right={<View style={{ flexDirection: 'row', flexWrap: 'wrap', flexShrink: 1, gap: 8, paddingVertical: 6, marginVertical: -6 }}><Pill on title={lib.text('auth.sign-up-as-a-coach')} /><Pill title={lib.text('common.parent')} name={lib.text('auth.sign-up-as-a-parent')} onPress={p.onParent} /></View>}>
      <View style={{ gap: 10 }}>
        <FieldBox label={lib.text('auth.email')} placeholder={lib.text('auth.you-example-com')} value={p.email} onChangeText={p.onEmail} error={p.errors.email} words={words} autoComplete="email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={320} editable={!p.busy} onSubmitEditing={p.onSubmit} />
        <FieldBox label={lib.text('auth.password')} placeholder={signup ? lib.text('auth.at-least-8-characters') : undefined} value={p.password} onChangeText={p.onPassword} error={p.errors.password} words={words} autoComplete={signup ? 'new-password' : 'current-password'} {...secret} side={show} />
        {signup && <FieldBox label={lib.text('auth.confirm-password')} placeholder={lib.text('auth.type-it-again')} value={p.confirm} onChangeText={p.onConfirm} error={p.errors.confirm} words={words} autoComplete="new-password" {...secret} />}
      </View>
      {!signup && <Tap reach={{ top: 9, right: 0, bottom: 18, left: 8 }} accessibilityLabel={lib.text('auth.forgot-password')} disabled={p.busy} onPress={p.onForgot} style={{ alignSelf: 'flex-end', marginTop: 10, zIndex: 1 }}><T size={13} weight={700} color={v6.main}>{lib.text('auth.forgot-password')}</T></Tap>}
      {!!p.failure && <ErrorText size={13} message={p.failure} words={words} style={{ marginTop: 12 }} />}
      {!!p.onNewLink && <Btn title={lib.text('auth.request-a-new-link')} onPress={p.onNewLink} style={{ marginTop: 12 }} />}
      {!!p.message && <T role="status" size={13} color={v6.good} style={{ marginTop: 12 }}>{p.message}</T>}
      {p.extra}
      {stuck && <SupportMail screen={lib.text(signup ? 'auth.create-account' : 'auth.sign-in')} />}
      <Btn kind="main" title={p.busy ? lib.text('auth.please-wait') : lib.text(signup ? 'auth.create-account' : 'auth.sign-in')} disabled={p.busy} onPress={p.onSubmit} style={{ marginTop: 20 }} />
      {p.google && <><T size={13} color={v6.muted} style={{ textAlign: 'center', marginVertical: 12 }}>{lib.text('auth.or')}</T><Btn title={lib.text(signup ? 'auth.sign-up-with-google' : 'auth.continue-with-google')} tag={p.googleTag ? lib.text('auth.simulated') : undefined} disabled={p.busy} onPress={p.onGoogle} /></>}
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 3.4, marginTop: 2, paddingVertical: 14, marginBottom: -14 }}>
        {signup && <T size={13} color={v6.muted}>{lib.text('auth.already-have-an-account')}</T>}
        <Tap reach={{ top: 13, right: 8, bottom: 14, left: 3 }} disabled={p.busy} onPress={p.onSwitch}><T size={13} weight={700} color={v6.main}>{lib.text(signup ? 'auth.sign-in' : 'auth.create-account')}</T></Tap>
      </View>
  </AccountPage>;
}
