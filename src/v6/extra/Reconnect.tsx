// V6-XSC-07 "Let's reconnect": signed in, but the academy could not be read. The earlier page's words and rules (src/ui/NoConnect.tsx, ONB-R20): it never shows an
// empty workspace, and when the session itself ended it offers Sign in instead of Retry.
import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../auth/AuthProvider';
import { useOnline } from '../../ui/useOnline';
import { SCREEN, useBack } from '../../ui/v6/back';
import { Btn, ErrorText, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Ask } from '../../ui/v6/Sheet';
import { Toast } from '../../ui/v6/Toast';
import { useOutbox } from '../outbox';
import { outbox } from '../outbox/live';
import { PlainPage, SupportMail } from './parts';

export function Reconnect({ screen, error, authFailure, retrying, onRetry, onSignIn, onBack }: { /** Its name in the e-mail to support. */ screen: string; error: string | null; authFailure: boolean; retrying: boolean; onRetry: () => void; onSignIn: () => void; /** Left out where going back would end the account for good. */ onBack?: () => void }) {
  const user = useAuth().session?.user.id, online = useOnline(), was = useRef(online), again = useRef(onRetry), [asking, setAsking] = useState(false), waits = useOutbox().waiting > 0; again.current = onRetry;
  useEffect(() => { if (user) void outbox.refresh(user).catch(() => undefined); }, [user]);
  // The connection is back: tried by itself, and what waits on this phone goes with it (QA-DEF-13584). An ended session needs the coach.
  useEffect(() => { const back = online && !was.current; was.current = online; if (back && !authFailure) again.current(); }, [online, authFailure]);
  const leave = onBack && (authFailure ? onBack : () => setAsking(true)); useBack(SCREEN, leave ?? onRetry);
  const { t, c } = useLook(), message = authFailure ? t('reconnect.session-ended') : error;
  return <PlainPage testID="v6-reconnect" over={<Toast />} title={t('reconnect.title')} onBack={leave}>
    <T size={13} color={c.muted} style={{ textAlign: 'center', marginBottom: 8 }}>{t('reconnect.why')}</T>
    {!!message && <ErrorText size={13} message={message} words={{ details: t('auth.details'), reference: code => t('auth.reference-code', { code }) }} style={{ marginTop: 4 }} />}
    {waits && <T accessibilityRole="alert" size={13} color={c.soft} style={{ textAlign: 'center', marginTop: 8 }}>{t('reconnect.waits')}</T>}
    {authFailure ? <Btn kind="main" title={t('auth.sign-in')} onPress={onSignIn} style={{ marginTop: 20 }} />
      : <Btn kind="main" title={t(retrying ? 'reconnect.retrying' : 'reconnect.retry')} label={t('reconnect.retry')} disabled={retrying} onPress={onRetry} style={{ marginTop: 20 }} />}
    <SupportMail screen={screen} top={8} />
    <Ask visible={asking} title={t('b_profile.leave-title')} message={t('reconnect.leave-message')} yes={t('reconnect.stay')} no={t('b_profile.leave-sign-out')} onYes={() => setAsking(false)} onClose={() => setAsking(false)} onNo={() => { setAsking(false); onBack?.(); }} />
  </PlainPage>;
}
/** V6-XSC-05 On Sign in, for an address that is not confirmed yet. Its words count the seconds until the next e-mail may go (src/auth/flows.ts). */
export function ResendButton(p: { title: string; disabled: boolean; onPress: () => void }) { return <Btn {...p} style={{ marginTop: 12 }} />; }
