// A coach the academy has removed (QA-DEF-13349): say so, instead of a fault message or a bare set-up. Anything else goes straight on.
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { inviteService } from '../../spaces/links';
import { Btn, Stage, T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Opening } from '../more/Opening';
import type { RpcLike } from './service';

export function AccessEnded({ client, fallback }: { client: RpcLike | null; fallback: React.ReactNode }) {
  const [ended, setEnded] = useState<string | null | undefined>(undefined), { t, c } = useLook();
  useEffect(() => {
    let live = true;
    void inviteService.myLinks(client).then(links => { if (live) setEnded(links.some(l => l.status === 'active') ? null : links.find(l => l.status === 'ended')?.academyName ?? null); });
    return () => { live = false; };
  }, [client]);
  if (ended === null) return <>{fallback}</>;
  if (ended === undefined) return <Opening />;
  return <Stage testID="v6-access-ended" glow={c.glow} base={c.base}>
    <View style={{ flex: 1, justifyContent: 'center', padding: 24, gap: 12 }}>
      <T accessibilityRole="header" aria-level={1} size={23} weight={800} line={1.2}>{t('a_invite.access-ended', { academy: ended })}</T>
      <T size={13} color={c.muted}>{t('a_invite.access-ended-sub')}</T>
      <Btn kind="main" title={t('common.continue')} onPress={() => setEnded(null)} style={{ marginTop: 8 }} />
    </View>
  </Stage>;
}
