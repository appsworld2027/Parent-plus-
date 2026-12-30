// V6-XSC-09 The check of an invited assistant's access, after sign-in. What is checked and when is src/staff/AssistantGate.tsx's; this draws its three answers.
import React from 'react';
import { View } from 'react-native';
import { useSignOut } from '../../auth/SignOutButton';
import { Btn, ErrorText, useTopSpace } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Ask } from '../../ui/v6/Sheet';
import { Toast } from '../../ui/v6/Toast';
import { Opening } from '../more/Opening';
import { pictureWaits } from '../picture/waits';
import { PlainPage } from './parts';

export function CheckingAccess() { return <Opening />; }
/** A failed check never drops a real assistant into academy setup: only another try, or signing out. */
export function AccessFailed({ onRetry, signOut }: { onRetry: () => void; signOut: React.ReactNode }) {
  const { t } = useLook();
  return <PlainPage testID="v6-access" over={<Toast />}><ErrorText size={13} message={t('access.failed')} style={{ marginTop: 12, marginBottom: 20 }} /><Btn kind="main" title={t('shell.try-again')} onPress={onRetry} style={{ marginBottom: 12 }} />{signOut}</PlainPage>;
}
/** Why an invitation was not accepted, above the page that opens instead. */
export function InviteNote({ note, children }: React.PropsWithChildren<{ note: string }>) {
  const { c } = useLook(), top = useTopSpace();
  return <View style={{ flex: 1, backgroundColor: c.base }}><View testID="v6-invite-note" style={{ paddingTop: top + 8, paddingHorizontal: 16, paddingBottom: 8 }}><ErrorText size={13} message={note} /></View>{children}</View>;
}
/** Sign out where there is no Settings page to do it from. It asks first when notes or attendance on this phone were not sent. */
export function SignOut({ disabled = false, loadVoiceDrafts }: Parameters<typeof useSignOut>[0]) {
  const { t } = useLook(), o = useSignOut({ loadVoiceDrafts });
  return <><Btn title={t(o.busy ? 'access.signing-out' : 'settings.sign-out')} disabled={disabled || o.busy} onPress={() => { void o.check(); }} />
    <Ask visible={o.confirm} title={t(o.practice ? 'auth.practice-title' : 'access.drafts-title')} message={o.practice ? t('auth.practice-message') : `${pictureWaits() ? `${t('picture.sign-out')} ` : ''}${o.items.length ? `${t('access.drafts-list', { items: o.items.join(', ') })} ` : ''}${t('access.drafts-message')}`} yes={t(o.practice ? 'settings.sign-out' : 'settings.drafts-yes')} no={t('shell.keep-editing')} onYes={() => { void o.finish(); }} onNo={() => o.setConfirm(false)} /></>;
}
