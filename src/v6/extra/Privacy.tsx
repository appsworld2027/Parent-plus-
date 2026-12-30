// V6-XSC-38 Change password and Sign out of all devices, opened from Settings, Privacy; `children` are the data cards (V6-XSC-39).
// The checks, requests and messages are the earlier page's (useAccountSettings); only the look is V6's.
import React from 'react';
import { View } from 'react-native';
import { useAccountSettings } from '../../auth/AccountSettings';
import { V6_MIN_PASSWORD_CHARS } from '../../auth/rules';
import { Btn, ErrorText, FieldBox, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Card, Quiet } from '../../ui/v6/parts';
import { Ask } from '../../ui/v6/Sheet';
import { diagnosticBuild } from '../../version';
import { pictureWaits } from '../picture/waits';
import { CardTitle, SupportMail } from './parts';

const gap = { marginTop: 12 }, near = { marginTop: 8 }, SECRET = { secureTextEntry: true, autoCapitalize: 'none', autoCorrect: false, maxLength: 1024 } as const;
export function Privacy({ onBack, children }: React.PropsWithChildren<{ onBack: () => void }>) {
  const { t, c } = useLook(), a = useAccountSettings(V6_MIN_PASSWORD_CHARS), words = { details: t('auth.details'), reference: (code: string) => t('auth.reference-code', { code }) };
  return <>
    <Card>
      <CardTitle>{t('password.title')}</CardTitle>
      <View style={{ gap: 10, marginTop: 10 }}>
      <FieldBox label={t('password.current')} value={a.current} onChangeText={a.setCurrent} autoComplete="current-password" {...SECRET} />
      <FieldBox label={t('auth.new-password')} value={a.next} onChangeText={a.setNext} autoComplete="new-password" {...SECRET} />
      <FieldBox label={t('auth.confirm-password')} value={a.again} onChangeText={a.setAgain} autoComplete="new-password" {...SECRET} />
      </View>
      <Quiet style={near}>{t('auth.at-least-characters', { count: V6_MIN_PASSWORD_CHARS })}</Quiet>
      {!!a.failure && <ErrorText id="err-password-change" size={13} message={a.failure} words={words} style={near} />}
      {!!a.done && <T role="status" size={13} color={c.good} style={near}>{a.done}</T>}
      <Btn kind="main" title={t(a.busy ? 'auth.please-wait' : 'password.save')} disabled={a.busy} onPress={() => { void a.save(); }} style={gap} />
    </Card>
    <Card>
      <CardTitle>{t('password.everywhere')}</CardTitle>
      <Quiet style={{ marginTop: 4 }}>{t('password.everywhere-why')}</Quiet>
      {!!a.signOutError && <ErrorText id="err-sign-out" size={13} message={a.signOutError} words={words} style={near} />}
      <Btn title={t('password.everywhere')} disabled={a.signingOut} onPress={() => a.setConfirmAll(true)} style={gap} />
    </Card>
    {children}
    <Card>
      <CardTitle>{t('password.about')}</CardTitle>
      <Quiet style={{ marginTop: 4 }}>{t('password.version', { version: diagnosticBuild })}</Quiet>
      <SupportMail screen={t('password.screen')} />
    </Card>
    <Btn title={t('common.back')} label={t('password.back')} onPress={onBack} style={gap} />
    <Ask visible={a.confirmAll} title={t('password.everywhere-ask')} message={a.practice ? t('auth.practice-message') : `${t('password.everywhere-line')} ${t('settings.phone-everywhere')}${pictureWaits() ? ` ${t('picture.sign-out')}` : ''}`} yes={t('password.everywhere-yes')} no={t('password.cancel')} onYes={() => { void a.everywhere(); }} onNo={() => a.setConfirmAll(false)} />
  </>;
}
