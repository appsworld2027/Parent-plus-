// V6-XSC-06 Opening: the page between starting the app and the first screen. The font, the sign-in and the first screen are each waited for on this one page,
// so nothing jumps. V6 draws none of them: it borrows the sign-in pages' frame, and stands outside the shell.
import React from 'react';
import { AccountPage } from '../../auth/AccountForm';
import { useLook } from '../../ui/v6/look';
import { Loading } from '../../ui/v6/states';
import { Toast } from '../../ui/v6/Toast';
import { SupportMail } from '../extra/parts';

/** `start`: the app itself is still loading, before anything else exists. `support`: the way to support, as on the earlier page. */
export function Opening({ start = false, support = false }: { start?: boolean; support?: boolean }) {
  const { lib, t } = useLook();
  return <AccountPage testID="v6-opening-classes" lib={lib} title={t(start ? 'opening.loading-coach-plus' : 'opening.opening-your-classes')} over={support && <Toast />}>
    <Loading />
    {support && <SupportMail screen={t('auth.sign-in')} />}
  </AccountPage>;
}
