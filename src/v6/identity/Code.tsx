// The page's QR code: only of the live https page address (src/creative pageQr). Otherwise one plain sentence says why there is none.
import React from 'react';
import { View } from 'react-native';
import { SvgXml } from 'react-native-svg';
import { pageQr } from '../../creative';
import { Btn } from '../../ui/v6/kit';
import { Quiet } from '../../ui/v6/parts';
import { useLook, useShell } from '../shell';
import { assetSnapshot } from './facts';
import type { Identity } from './useIdentity';

export function useCode(data: Identity) {
  const { c } = useLook();
  const theme = { key: 'v4' as const, base: c.qr, surface: c.panelFrom, raised: c.panelTo, text: c.ink, muted: c.muted, accent: c.accent, onAccent: c.onAccent };
  return pageQr(assetSnapshot({ coachName: '', activity: '', area: '', ageGroup: '', about: '', timings: [] }, data.url, data.my?.ownAddress /* Your page is ready asks before the page is read */), 'plain', theme, data.origin, 114, data.names);
}
/** V6's 128-point white square. */
export function Code({ svg }: { svg: string }) {
  const { t, c } = useLook();
  return <View testID="v6-code" accessible accessibilityRole="image" accessibilityLabel={t('qr.label')} style={{ width: 128, height: 128, padding: 7, borderRadius: 12, backgroundColor: c.white }}><SvgXml xml={svg} width={114} height={114} /></View>;
}
/** The code of Share your page, half as large. Empty while the page has none. */
export function SmallCode({ code }: { code: string | null }) { const { t, c } = useLook(); return <View testID="v6-code" accessible accessibilityRole="image" accessibilityLabel={t(code ? 'qr.label' : 'qr.publish-first')} style={{ width: 64, height: 64, padding: 4, borderRadius: 9, backgroundColor: c.white }}>{!!code && <SvgXml xml={code} width={56} height={56} />}</View>; }
export function NoCode({ reason }: { reason: 'not_published' | 'unsafe_link' }) {
  const { t } = useLook(), { go } = useShell();
  return <View style={{ gap: 8, alignItems: 'center' }}><Quiet center>{t(reason === 'not_published' ? 'qr.publish-first' : 'qr.not-here')}</Quiet>
    {reason === 'not_published' && <Btn small title={t('qr.open-page')} onPress={() => go('page')} />}</View>;
}
