// V6-XSC-07 "Let's reconnect": signed in, but the academy could not be read. The earlier page's words and rules (src/ui/NoConnect.tsx, ONB-R20): it never shows an
// empty workspace, and when the session itself ended it offers Sign in instead of Retry. What waits on the phone is said and sent from here too; it opens by itself (src/auth/comesBack.ts).
import React, { useState } from 'react';
import { SCREEN, useBack } from '../../ui/v6/back';
import { Btn, ErrorText, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Ask } from '../../ui/v6/Sheet';
import { Toast } from '../../ui/v6/Toast';
import { OutboxHost } from '../outbox/Host';
import { WaitsLine } from '../outbox/Notice';
import { PlainPage, SupportMail } from './parts';

export function Reconnect({ screen, error, authFailure, retrying, onRetry, onSignIn, onBack }: { /** Its name in the e-mail to support. */ screen: string; error: string | null; authFailure: boolean; retrying: boolean; onRetry: () => void; onSignIn: () => void; /** Left out where going back would end the account for good. */ onBack?: () => void }) {
  const { t, c } = useLook(), message = authFailure ? t('reconnect.session-ended') : error, [asking, setAsking] = useState(false);
  // Signing in again needs a connection, so Back asks first; the phone's and the browser's Back do the same instead of leaving the app (QA-DEF-13508).
  const leave = onBack && (authFailure ? onBack : () => setAsking(true)); useBack(SCREEN, leave ?? onRetry);
  return <PlainPage testID="v6-reconnect" over={<Toast />} title={t('reconnect.title')} onBack={leave}>
    {!authFailure && <><OutboxHost /><WaitsLine /></>}
    <T size={13} color={c.muted} style={{ textAlign: 'center', marginBottom: 8 }}>{t('reconnect.why')}</T>
    {!!message && <ErrorText size={13} message={message} words={{ details: t('auth.details'), reference: code => t('auth.reference-code', { code }) }} style={{ marginTop: 4 }} />}
    {authFailure ? <Btn kind="main" title={t('auth.sign-in')} onPress={onSignIn} style={{ marginTop: 20 }} />
      : <Btn kind="main" title={t(retrying ? 'reconnect.retrying' : 'reconnect.retry')} label={t('reconnect.retry')} disabled={retrying} onPress={onRetry} style={{ marginTop: 20 }} />}
    <SupportMail screen={screen} top={8} />
    <Ask visible={asking} title={t('b_profile.leave-title')} message={t('reconnect.leave-message')} yes={t('reconnect.stay')} no={t('b_profile.leave-sign-out')} onYes={() => setAsking(false)} onClose={() => setAsking(false)} onNo={() => { setAsking(false); onBack?.(); }} />
  </PlainPage>;
}
/** V6-XSC-05 On Sign in, for an address that is not confirmed yet. Its words count the seconds until the next e-mail may go (src/auth/flows.ts). */
export function ResendButton(p: { title: string; disabled: boolean; onPress: () => void }) { return <Btn {...p} style={{ marginTop: 12 }} />; }
