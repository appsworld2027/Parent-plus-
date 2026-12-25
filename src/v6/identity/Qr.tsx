// V6-SCR-34 QR code: large, for a venue or a flyer.
import React from 'react';
import { View } from 'react-native';
import { Quiet } from '../../ui/v6/parts';
import { useLook } from '../shell';
import { Code, NoCode, useCode } from './Code';
import { IdentityPage, ShareButton } from './parts';
import type { Identity } from './useIdentity';

function Large({ data }: { data: Identity }) {
  const { t } = useLook(), code = useCode(data);
  if (!code.ok) return <View style={{ marginVertical: 14 }}><NoCode reason={code.reason} /></View>;
  // V6 draws the code 1.6 times its size from the top, in a box 210 high.
  return <><View style={{ height: 210, marginVertical: 14, alignItems: 'center' }}><View style={{ transform: [{ scale: 1.6 }], transformOrigin: 'top' }}><Code svg={code.svg} /></View></View>
    <Quiet center>{t('qr.opens-your-coaching-page')}</Quiet></>;
}
export function Qr() {
  const { t } = useLook();
  return <IdentityPage title={t('common.qr-code')} sub={t('qr.for-venue-flyers-and-events')}>{(data, facts) => <>
    <Large data={data} /><ShareButton kind="qr" data={data} facts={facts} />
  </>}</IdentityPage>;
}
