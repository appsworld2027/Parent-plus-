// V6-SCR-36 Programme brochure: what the child gains, at a glance.
import React from 'react';
import { View } from 'react-native';
import { T } from '../../ui/v6/kit';
import { Paper, Title } from '../../ui/v6/parts';
import { useLook } from '../shell';
import { IdentityPage, ShareButton } from './parts';
import { programmeWords } from './programme';
import type { Facts } from './useFacts';

function Sheet({ facts }: { facts: Facts }) {
  const { t, c } = useLook(), quiet = c.paperMuted;
  const words = programmeWords(facts, t);
  return <Paper padding={16}>
    <Title size={22} color={c.paperInk}>{words.title}</Title>
    <T size={13} color={quiet}>{words.by}</T>
    <T weight={700} color={c.paperInk} style={{ marginTop: 10 }}>{words.gainTitle}</T>
    {words.gains.map(gain => <T key={gain} size={13} color={quiet}>{`✓ ${gain}`}</T>)}
    <T weight={700} color={c.paperInk} style={{ marginTop: 10 }}>{words.glanceTitle}</T>
    <T size={13} color={quiet}>{words.glance}</T>
  </Paper>;
}
export function Brochure() {
  const { t } = useLook();
  return <IdentityPage title={t('brochure.programme-brochure')} sub={t('brochure.pdf-pin-in-your-whatsapp-group')}>{(data, facts) => <>
    <Sheet facts={facts} /><View style={{ marginTop: 10 }}><ShareButton kind="brochure" data={data} facts={facts} /></View>
  </>}</IdentityPage>;
}
