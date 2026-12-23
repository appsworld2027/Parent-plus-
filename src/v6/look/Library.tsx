// V6-SCR-31 Library: the fixed sets for the subject taught. Choosing here saves the same way as Make it yours.
import React, { useState } from 'react';
import { View } from 'react-native';
import { createLibrary, LOOK, type AppTextKey, type Tone } from '../../library';
import { T } from '../../ui/v6/kit';
import { Between, Card, GroupLabel, PictureChoice, Quiet, Segments, ThemeStrip } from '../../ui/v6/parts';
import { CoachAvatar } from '../../ui/v6/pictures';
import { Page, useLook } from '../shell';
import { SaveNotice } from './SaveNotice';

const TABS = [['avatars', 'library.avatars'], ['themes', 'library.themes'], ['palettes', 'library.colours'], ['fonts', 'library.fonts-tone']] as const;
const FONTS = [['rounded', 'personalise.rounded-default'], ['classic', 'personalise.classic-serif'], ['clean', 'personalise.clean-sans']] as const;
const TONES = [['playful', 'common.playful'], ['friendly', 'personalise.friendly'], ['professional', 'personalise.professional']] as const;
/** Subjects V6 drew its own short lines for. */
const DRAWN = ['drawing', 'phonetics', 'gymnastics', 'football'];

export function Library() {
  const { lib, t, c, coach, chosen, change } = useLook(), { theme, palette } = lib.look;
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('avatars');
  const subject = coach.subjectName.toLowerCase();
  const inTone = (id: Tone) => createLibrary({ subject: coach.subject, lookSubject: coach.home, subjectName: coach.subjectName, release: lib.release, saved: { ...chosen, tone: id } });
  const tagline = (id: Tone) => {
    const words = inTone(id), drawn = DRAWN.includes(coach.subject);
    if (id === 'professional') return words.text(drawn && coach.subject === 'phonetics' ? 'library.tagline-professional-phonetics' : 'library.tagline-professional', { subject });
    return drawn ? words.text(`library.tagline-${id}-${coach.subject}` as AppTextKey) : words.themeText('page.headline');
  };
  return <Page title={t('library.library')} sub={t('library.subject-same-set-every-time', { subject: coach.subjectName })}>
    <View style={{ marginBottom: 10 }}><Segments size={11.5} items={TABS.map(([id, key]) => ({ id, name: t(key) }))} value={tab} onChange={setTab} /></View>
    <SaveNotice />
    {tab === 'avatars' && <>
      {/* The prototype's screen is 2 points narrower than the phone (its frame), which decides where this line breaks. */}
      <View style={{ marginRight: 2 }}><Quiet>{t('library.illustrated-generic-and-never-a-likeness-sub')}</Quiet></View>
      <View style={{ gap: 10, marginVertical: 8 }}>{[0, 3].map(from => <View key={from} style={{ flexDirection: 'row', gap: 10 }}>
        {LOOK.avatars.slice(from, from + 3).map(a => <PictureChoice key={a.id} name={a.name} on={chosen.avatar === a.id} onPress={() => change({ avatar: a.id })} picture={<CoachAvatar id={a.id} size={60} soft />} />)}
      </View>)}</View>
      <Quiet>{t('library.other-subjects-get-their-own-outfit-and-prop')}</Quiet>
    </>}
    {tab === 'themes' && <>
      <Quiet>{t('library.chosen-by-what-you-teach')}</Quiet>
      {LOOK.themes.filter(x => x.subject === theme.subject).map(x => <Card key={x.id} padding={0} role="radio" aria-checked={theme.id === x.id} chosen={theme.id === x.id} style={{ overflow: 'hidden' }}
        onPress={() => change({ theme: x.id, palette: LOOK.palettes.find(p => p.subject === x.subject && p.default)!.id })}>
        <ThemeStrip colours={[x.colors.panelFrom, x.colors.panelTo, x.colors.activityFrom]} height={62} />
        <View style={{ paddingVertical: 11, paddingHorizontal: 14 }}><T weight={700}>{x.name}</T><Quiet>{t('library.fits', { fits: x.fits })}</Quiet></View>
      </Card>)}
    </>}
    {tab === 'palettes' && <>
      <Quiet>{t('library.colour-pairs')}</Quiet>
      {LOOK.palettes.filter(x => x.subject === palette.subject).map(p => <Card key={p.id} role="radio" aria-checked={palette.id === p.id} chosen={palette.id === p.id} onPress={() => change({ theme: theme.id, palette: p.id })}>
        <Between><T weight={700}>{p.name}</T><View style={{ flexDirection: 'row', gap: 6 }}>{[p.main, p.accent].map(colour => <View key={colour} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colour }} />)}</View></Between>
      </Card>)}
    </>}
    {tab === 'fonts' && <>
      <GroupLabel top={6}>{t('library.font-style')}</GroupLabel>
      {FONTS.map(([id, key], i) => <Card key={id} top={i ? 11 : 5} role="radio" aria-checked={chosen.font === id} chosen={chosen.font === id} onPress={() => change({ font: id })}>
        <T weight={700} face={id}>{t(key)}</T><T size={13} color={c.muted} face={id}>{t('library.font-sample', { subject })}</T>
      </Card>)}
      <GroupLabel>{t('library.tone')}</GroupLabel>
      {TONES.map(([id, key], i) => <Card key={id} top={i ? 11 : 5} role="radio" aria-checked={chosen.tone === id} chosen={chosen.tone === id} onPress={() => change({ tone: id })}>
        <T weight={700}>{t(key)}</T><Quiet>{`${inTone(id).toneText('today.greeting', { name: coach.name })} · ${tagline(id)}`}</Quiet>
      </Card>)}
    </>}
  </Page>;
}
