// V6-SCR-36 Programme brochure: what the child gains, at a glance.
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { withoutNamed } from '../../creative';
import { T } from '../../ui/v6/kit';
import { Paper, Title } from '../../ui/v6/parts';
import { useLook } from '../shell';
import { IdentityPage, ShareButton } from './parts';
import { assetSnapshot, glanceOf } from './facts';
import type { Facts } from './useFacts';

/** The library's lines as the file holds them (withoutNamed): one with a word that is also a child's name is left out. */
function useLines(facts: Facts, names: string[]): { gains: string[]; glance: string; named: boolean } {
  const { t } = useLook(), glance = glanceOf(facts, t), key = facts.gains.join('|');
  return useMemo(() => { const file = withoutNamed(assetSnapshot({ coachName: '', activity: '', area: '', ageGroup: '', about: '', timings: [], gains: facts.gains, glance }, null), names); return { gains: file.gains ?? [], glance: file.glance ?? '', named: !!glance && !file.glance }; }, [key, glance, names]); // eslint-disable-line react-hooks/exhaustive-deps -- `key` stands for the gains
}
function Sheet({ facts, names }: { facts: Facts; names: string[] }) {
  const { t, c } = useLook(), quiet = c.paperMuted, { gains, glance, named } = useLines(facts, names);
  return <Paper padding={16}>
    <Title size={22} color={c.paperInk}>{t('brochure.subject-programme', { subject: facts.subject })}</Title>
    <T size={13} color={quiet}>{t('common.with-coach-name', { name: facts.name })}</T>
    {gains.length > 0 && <T weight={700} color={c.paperInk} style={{ marginTop: 10 }}>{t('brochure.what-your-child-will-gain')}</T>}
    {gains.map(gain => <T key={gain} size={13} color={quiet}>{`✓ ${gain}`}</T>)}
    {!named && <><T weight={700} color={c.paperInk} style={{ marginTop: 10 }}>{t('common.at-a-glance')}</T>
      <T size={13} color={quiet}>{glance || t('brochure.nothing-yet')}</T></>}
  </Paper>;
}
export function Brochure() {
  const { t } = useLook();
  return <IdentityPage title={t('brochure.programme-brochure')} sub={t('brochure.pdf-pin-in-your-whatsapp-group')}>{(data, facts) => <>
    <Sheet facts={facts} names={data.names} /><View style={{ marginTop: 10 }}><ShareButton kind="brochure" data={data} facts={facts} /></View>
  </>}</IdentityPage>;
}
