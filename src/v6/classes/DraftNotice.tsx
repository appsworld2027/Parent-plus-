// The founder's notice of 16 Dec 2026: sport content no qualified coach has read yet says so wherever it stands. Visible, and it never holds anything back.
import React from 'react';
import { View } from 'react-native';
import { packReleaseState, type ExpertisePack } from '../../curriculum';
import { useLook } from '../../ui/v6/look';
import { Banner } from '../../ui/v6/parts';

export const isDraftSport = (pack: ExpertisePack | null | undefined) => !!pack && (pack.physical || packReleaseState(pack).notice);
/** `pull`: what follows already keeps this much distance, and V6's distances do not add up. */
export function DraftNotice({ pack, top = 11, pull = 0 }: { pack: ExpertisePack | null | undefined; top?: number; pull?: number }) {
  const { t } = useLook(); return isDraftSport(pack) ? <View style={{ marginBottom: -pull }}><Banner top={top}>{t('plan.draft-notice')}</Banner></View> : null;
}
