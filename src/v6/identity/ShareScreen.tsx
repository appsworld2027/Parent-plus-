// V6-SCR-38 Create & share. The page link and public words only; nothing is posted anywhere by the app.
import React from 'react';
import { LinkCard, Quiet } from '../../ui/v6/parts';
import { useLook, useShell } from '../shell';
import { useStill } from '../../ui/v6/still';
import { giveLink } from './give';
import { IdentityPage } from './parts';

export function ShareScreen() {
  const { t } = useLook(), { go, toast } = useShell(), still = useStill();
  return <IdentityPage title={t('share.create-share')} sub={t('share.choose-the-format-that-works-best')}>{data => <>
    <LinkCard title={t('share.web-page-link')} arrow={t('share.copy')} onPress={async () => {
      if (!data.url) { toast(t('share.publish-first')); go('page'); return; }
      const here = still(), did = await giveLink(data.url, t('share.page-invite'));
      if (did === 'closed') { if (here()) { toast(t('share.publish-first')); go('page'); } } else if (did !== 'shared') toast(t(did === 'copied' ? 'share.link-copied' : 'share.copy-failed'));
    }} />
    <LinkCard title={t('share.qr-code')} onPress={() => go('qr')} />
    <LinkCard title={t('share.digital-card')} onPress={() => go('card')} />
    <LinkCard title={t('share.whatsapp-share')} onPress={() => go('wa')} />
    <LinkCard title={t('share.programme-brochure')} onPress={() => go('brochure')} />
    <Quiet style={{ marginTop: 11 }}>{t('share.nothing-is-posted-publicly-you-share-what-yo')}</Quiet>
  </>}</IdentityPage>;
}
