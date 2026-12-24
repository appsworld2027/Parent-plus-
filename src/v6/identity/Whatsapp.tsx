// V6-SCR-35 WhatsApp kit: profile picture and group banner. An identity look, not marketing.
import { toParents } from '../shell/called';
import React from 'react';
import { View } from 'react-native';
import { Card, Quiet, ShareCard, Title } from '../../ui/v6/parts';
import { CoachAvatar, useCharacter } from '../../ui/v6/pictures';
import { useLook } from '../shell';
import { IdentityPage, ShareButton } from './parts';

export function Whatsapp() {
  const { t, coach } = useLook(), character = useCharacter();
  return <IdentityPage title={t('common.whatsapp-kit')} sub={t('wa.identity-look-not-marketing')}>{(data, facts) => <>
    <Card><View style={{ alignItems: 'center' }}><CoachAvatar size={90} />
      <Title center style={{ marginTop: 8 }}>{toParents(coach, n => t('wa.name-subject', { ...n, subject: facts.subject }))}</Title><Quiet center>{t('wa.profile-photo-and-status')}</Quiet></View></Card>
    <View style={{ marginTop: 11 }}><ShareCard ratio={2.4}><Title size={20}>{facts.parentName}</Title><Quiet>{t('common.subject-classes', { subject: facts.subject })}</Quiet>
      {!character && <View style={{ position: 'absolute', right: 16, bottom: 16 }}><CoachAvatar size={72} /></View>}</ShareCard></View>
    <Quiet style={{ marginTop: 8 }}>{data.members === 1 ? t('wa.group-banner-one-member') : data.members ? t('wa.group-banner-group-members-members', { members: data.members }) : t('wa.group-banner')}</Quiet>
    <ShareButton kind="wa" data={data} facts={facts} />
  </>}</IdentityPage>;
}
