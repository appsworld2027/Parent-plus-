// The password pages in the V6 look: Reset password with Enter the code, New password, Check your email (V6-XSC-01 to 04). V6 draws none of them, so they borrow
// Create account's parts and keep their earlier words. Looks only: AuthGate owns every rule and request.
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { createLibrary, shipped } from '../library';
import { useLook } from '../ui/v6/look';
import { SupportMail } from '../v6/extra/parts';
import { Btn, ErrorText, FieldBox, T, v6 } from '../ui/v6/kit';
import { AccountPage, ShowPassword, errorWords, secretInput } from './AccountForm';
import type { BlurLike } from './passwordReveal';

type Common = { failure: string; message: string; busy: boolean };
export type PasswordFormProps = Common & (
  | { page: 'recover'; email: string; onEmail: (v: string) => void; error?: string; onSend: () => void; onBack: () => void; canEnterCode: boolean; codeOpen: boolean; onOpenCode: () => void; code: string; onCode: (v: string) => void; onVerify: () => void }
  | { page: 'new-password'; /** The account of the link, as the login service gave it. */ account?: string; password: string; confirm: string; onPassword: (v: string) => void; onConfirm: (v: string) => void; errors: { password?: string; confirm?: string }; help: string; minimum: number;
      reveal: boolean; onReveal: () => void; onRevealPressIn: () => void; onFieldBlur: (e?: BlurLike) => void; onSave: () => void; onCancel: () => void }
  | { page: 'check-email'; resend: { title: string; disabled: boolean }; onResend: () => void; onBack: () => void });

export function PasswordForm(p: PasswordFormProps) {
  const { lib: { release } } = useLook(), lib = useMemo(() => createLibrary({ subject: 'drawing', subjectName: 'Drawing', release }), [release]), words = errorWords(lib);
  // A founder's wording that leaves the address out must not hide whose password it is (QA-DEF-14974).
  const named = (text: string, email: string) => text.includes(email) ? text : shipped('auth.new-password-account', { email });
  const line = (text: string) => <T size={13} color={v6.muted} style={{ textAlign: 'center', marginBottom: 8 }}>{text}</T>;
  const outcome = <>
    {!!p.failure && <ErrorText size={13} message={p.failure} words={words} style={{ marginTop: 12 }} />}
    {!!p.message && <T role="status" accessibilityLiveRegion="polite" size={13} color={v6.good} style={{ marginTop: 12 }}>{p.message}</T>}
  </>;
  const main = (title: string, onPress: () => void) => <Btn kind="main" title={p.busy ? lib.text('auth.please-wait') : title} disabled={p.busy} onPress={onPress} style={{ marginTop: 20 }} />;
  const plain = (title: string, onPress: () => void, disabled = p.busy) => <Btn title={title} disabled={disabled} onPress={onPress} style={{ marginTop: 12 }} />;

  if (p.page === 'check-email') return <AccountPage testID="v6-check-email" lib={lib} title={lib.text('auth.check-your-email')} large onBack={p.onBack}>
    <T role="status" accessibilityLiveRegion="polite" size={14} color={v6.soft} style={{ textAlign: 'center', marginBottom: 12 }}>{lib.text('auth.sign-up-accepted')}</T>
    {line(lib.text('auth.check-email-why'))}
    {outcome}
    {plain(p.resend.title, p.onResend, p.resend.disabled)}
    {plain(lib.text('auth.back-to-sign-in'), p.onBack, false)}
    <SupportMail screen={lib.text('auth.check-your-email')} />
  </AccountPage>;

  if (p.page === 'new-password') {
    const secret = secretInput({ ...p, onSubmit: p.onSave });
    return <AccountPage testID="v6-new-password" lib={lib} title={lib.text('auth.choose-a-new-password')} large>
      {line(lib.text('auth.new-password-line'))}
      {!!p.account && line(named(lib.text('auth.new-password-account', { email: p.account }), p.account))}
      <View style={{ gap: 10 }}>
        <View>
          <FieldBox label={lib.text('auth.new-password')} value={p.password} onChangeText={p.onPassword} error={p.errors.password} words={words} autoComplete="new-password" {...secret} side={<ShowPassword lib={lib} {...p} />} />
          <T size={12.5} color={v6.muted} style={{ marginTop: 4 }}>{lib.text('auth.at-least-characters', { count: p.minimum })}</T>
        </View>
        <FieldBox label={lib.text('auth.confirm-password')} value={p.confirm} onChangeText={p.onConfirm} error={p.errors.confirm} words={words} autoComplete="new-password" {...secret} />
      </View>
      {outcome}
      {!!p.help && <T role="status" accessibilityLiveRegion="polite" size={13} color={v6.muted} style={{ marginTop: 12 }}>{p.help}</T>}
      {main(lib.text('auth.save-new-password'), p.onSave)}
      {plain(lib.text('auth.cancel'), p.onCancel)}
      <SupportMail screen={lib.text('auth.new-password')} />
    </AccountPage>;
  }

  return <AccountPage testID="v6-recover" lib={lib} title={lib.text('auth.lets-get-you-back-in')} large onBack={p.onBack}>
    {line(lib.text('auth.recover-line'))}
    {line(lib.text('auth.recover-support'))}
    <View style={{ gap: 10 }}>
      <FieldBox label={lib.text('auth.email-address')} value={p.email} onChangeText={p.onEmail} error={p.error} words={words} autoComplete="email" keyboardType="email-address" autoCapitalize="none" autoCorrect={false} maxLength={320} editable={!p.busy} onSubmitEditing={p.onSend} />
      {p.codeOpen && <FieldBox label={lib.text('auth.recovery-code')} value={p.code} onChangeText={p.onCode} autoComplete="one-time-code" autoCorrect={false} maxLength={12} editable={!p.busy} onSubmitEditing={p.onVerify} />}
    </View>
    {outcome}
    {p.codeOpen ? <>{main(lib.text('auth.verify-code'), p.onVerify)}{plain(lib.text('auth.send-recovery-email'), p.onSend)}</>
      : <>{main(lib.text('auth.send-recovery-email'), p.onSend)}{p.canEnterCode && plain(lib.text('auth.enter-the-code'), p.onOpenCode)}</>}
    {plain(lib.text('auth.back-to-sign-in'), p.onBack)}
    <SupportMail screen={lib.text('auth.reset-password')} />
  </AccountPage>;
}
