// V6-SCR-32 Marketing kit: six formats of one identity.
import React from 'react';
import { View } from 'react-native';
import { Btn } from '../../ui/v6/kit';
import { Tiles } from '../../ui/v6/parts';
import { useLook, useShell } from '../shell';
import { IdentityPage } from './parts';

const TILES = [['🌐', 'kit.web-page', 'kit.your-full-coaching-profile', 'page'], ['🪪', 'kit.digital-card', 'kit.quick-shareable-identity', 'card'], ['▦', 'common.qr-code', 'kit.for-venue-flyers-events', 'qr'],
  ['💬', 'common.whatsapp-kit', 'kit.profile-group-banner', 'wa'], ['📄', 'kit.brochure', 'kit.pdf-to-pin-in-a-group', 'brochure'], ['🖼', 'kit.poster', 'kit.join-our-classes', 'creative']] as const;

export function Kit() {
  const { t } = useLook(), { go } = useShell();
  return <IdentityPage title={t('kit.marketing-kit')} sub={t('kit.personalise-and-share-your-identity')}>{() => <>
    <Tiles items={TILES.map(([icon, title, sub, to]) => ({ icon, title: t(title), sub: t(sub), onPress: () => go(to) }))} />
    <View style={{ marginTop: 11 }}><Btn kind="main" title={t('kit.create-share')} onPress={() => go('share')} /></View>
  </>}</IdentityPage>;
}
