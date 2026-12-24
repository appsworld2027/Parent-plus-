// V6-SCR-37 Marketing poster.
import React from 'react';
import { View } from 'react-native';
import { T } from '../../ui/v6/kit';
import { Quiet, ShareCard } from '../../ui/v6/parts';
import { CoachAvatar, useCharacter } from '../../ui/v6/pictures';
import { useLook } from '../shell';
import { IdentityPage, ShareButton } from './parts';
import type { Facts } from './useFacts';

function Art({ facts }: { facts: Facts }) {
  const { t, c } = useLook(), character = useCharacter();
  return <ShareCard ratio={0.85} poster>
    {!character && <View style={{ marginBottom: 14 }}><CoachAvatar size={96} /></View>}
    <T accessibilityRole="header" size={32} weight={700} line={1} track={-0.03} color={c.accent}>{t('creative.join')}{'\n'}<T size={32} weight={700} line={1} track={-0.03} color={c.white}>{t('common.subject-classes', { subject: facts.subject })}</T></T>
    <T style={{ marginVertical: 6 }}>{t('common.with-coach-name', { name: facts.name })}</T>
    {/* V6's "New batch · admissions open" waits until something records it (QA-DEF-13442). */}
  </ShareCard>;
}
export function Poster() {
  const { t } = useLook();
  return <IdentityPage title={t('creative.marketing-poster')} sub={t('creative.shareable-creative')}>{(data, facts) => <>
    <Art facts={facts} /><Quiet style={{ marginTop: 8 }}>{t('creative.facts-come-from-your-profile-no-exaggerated')}</Quiet><ShareButton kind="creative" data={data} facts={facts} />
  </>}</IdentityPage>;
}
