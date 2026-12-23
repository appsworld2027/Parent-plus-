// What all eight identity screens have in common: the frame, the states, who may use them, and the Share button.
import React, { useRef, useState } from 'react';
import { View } from 'react-native';
import { useAuth } from '../../auth/AuthProvider';
import { sharingEntitlements, type ShareRole } from '../../sharing';
import { Btn } from '../../ui/v6/kit';
import { EmptyCard, ErrorCard, Loading } from '../../ui/v6/states';
import { Page, useLook, useShell } from '../shell';
import { shareFile, type FileKind } from './actions';
import { assetSnapshot } from './facts';
import { useFacts, type Facts } from './useFacts';
import { useIdentity, type Identity } from './useIdentity';

type Draw = (data: Identity, facts: Facts, reload: () => Promise<void>) => React.ReactNode;
export function IdentityPage({ title, sub, children }: { title: string; sub: string; children: Draw }) {
  const role = useAuth().academy?.role as ShareRole | undefined, { t } = useLook();
  return <Page title={title} sub={sub}>
    {sharingEntitlements(role).identityAssets ? <Loaded>{children}</Loaded> : <EmptyCard icon="🏫" title={t('share.staff-title')} message={t('share.staff-message')} />}
  </Page>;
}
function Loaded({ children }: { children: Draw }) {
  const { data, failed, retry, reload } = useIdentity();
  if (failed) return <ErrorCard onRetry={retry} />;
  if (!data) return <Loading />;
  return <Drawn data={data} reload={reload}>{children}</Drawn>;
}
function Drawn({ data, reload, children }: { data: Identity; reload: () => Promise<void>; children: Draw }) {
  return <>{children(data, useFacts(data), reload)}</>;
}
/** V6's "Share" under a format: hands over the file when the page is live, then opens Create & share. */
export function ShareButton({ kind, data, facts, top = 10 }: { kind: FileKind; data: Identity; facts: Facts; top?: number }) {
  const { t, c } = useLook(), shell = useShell(), [busy, setBusy] = useState(false), lock = useRef(false);
  const press = async () => {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try {
      if (data.url) {
        const theme = { key: 'v4' as const, base: c.base, surface: c.panelFrom, raised: c.panelTo, text: c.ink, muted: c.muted, accent: c.accent, onAccent: c.onAccent };
        const snap = assetSnapshot({ coachName: facts.name, activity: data.published?.activity || facts.subject, area: facts.area, ageGroup: facts.age, about: facts.about, timings: data.timings }, data.url);
        const out = await shareFile(kind, snap, theme, data.origin);
        if (out !== 'shared') shell.toast(t(out === 'saved' ? 'share.saved' : 'share.file-failed'));
      }
      shell.go('share');
    } finally { lock.current = false; setBusy(false); }
  };
  return <View style={{ marginTop: top }}><Btn kind="main" title={t('share.button')} disabled={busy} onPress={() => void press()} /></View>;
}
