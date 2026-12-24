// V6-SCR-36 Programme brochure: what the child gains, at a glance.
import React from 'react';
import { View } from 'react-native';
import { T } from '../../ui/v6/kit';
import { Paper, Title } from '../../ui/v6/parts';
import { useLook } from '../shell';
import { IdentityPage, ShareButton } from './parts';
import { glanceOf } from './facts';
import type { Facts } from './useFacts';

function Sheet({ facts }: { facts: Facts }) {
  const { t, c } = useLook(), quiet = c.paperMuted;
  return <Paper padding={16}>
    <Title size={22} color={c.paperInk}>{t('brochure.subject-programme', { subject: facts.subject })}</Title>
    <T size={13} color={quiet}>{t('common.with-coach-name', { name: facts.name })}</T>
    <T weight={700} color={c.paperInk} style={{ marginTop: 10 }}>{t('brochure.what-your-child-will-gain')}</T>
    {facts.gains.map(gain => <T key={gain} size={13} color={quiet}>{`✓ ${gain}`}</T>)}
    <T weight={700} color={c.paperInk} style={{ marginTop: 10 }}>{t('common.at-a-glance')}</T>
    <T size={13} color={quiet}>{glanceOf(facts, t) || t('brochure.nothing-yet')}</T>
  </Paper>;
}
export function Brochure() {
  const { t } = useLook();
  return <IdentityPage title={t('brochure.programme-brochure')} sub={t('brochure.pdf-pin-in-your-whatsapp-group')}>{(data, facts) => <>
    <Sheet facts={facts} /><View style={{ marginTop: 10 }}><ShareButton kind="brochure" data={data} facts={facts} /></View>
  </>}</IdentityPage>;
}
