// V6-SCR-33 Digital visiting card.
import React from 'react';
import { View } from 'react-native';
import { T } from '../../ui/v6/kit';
import { Quiet, ShareCard, Title } from '../../ui/v6/parts';
import { CoachAvatar, useCharacter } from '../../ui/v6/pictures';
import { useLook } from '../shell';
import { Code, NoCode, useCode } from './Code';
import { IdentityPage, ShareButton } from './parts';
import type { Facts } from './useFacts';
import type { Identity } from './useIdentity';

function VisitingCard({ facts }: { facts: Facts }) {
  const { t } = useLook(), character = useCharacter();
  const lines = [facts.days && `🗓 ${facts.days}`, facts.hours && `🕓 ${facts.hours}`, facts.area && `📍 ${facts.area}`].filter(Boolean) as string[];
  return <ShareCard ratio={1.7}>
    <Title size={22}>{t('profprev.coach-name', { name: facts.name })}</Title><Quiet>{facts.tag}</Quiet>
    <View style={{ marginTop: 12 }}>{lines.map(x => <T key={x} size={12} line={1.9}>{x}</T>)}</View>
    {!character && <View style={{ position: 'absolute', right: 16, bottom: 16 }}><CoachAvatar size={72} /></View>}
  </ShareCard>;
}
function Scan({ data }: { data: Identity }) {
  const { t } = useLook(), code = useCode(data);
  return <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center', marginVertical: 14 }}>
    {code.ok ? <><Code svg={code.svg} /><Quiet>{t('card.scan-to-enquire')}</Quiet></> : <View style={{ flex: 1 }}><NoCode reason={code.reason} /></View>}
  </View>;
}
export function Card() {
  const { t } = useLook();
  return <IdentityPage title={t('card.digital-visiting-card')} sub={t('card.share-on-whatsapp')}>{(data, facts) => <>
    <VisitingCard facts={facts} /><Scan data={data} /><ShareButton kind="card" data={data} facts={facts} />
  </>}</IdentityPage>;
}
