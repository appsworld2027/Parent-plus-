// V6-SCR-31 Library: the fixed sets for the subject taught. Choosing here saves the same way as Make it yours.
import React, { useState } from 'react';
import { Pressable, ScrollView, View, type ViewStyle } from 'react-native';
import { createLibrary, LOOK, type AppTextKey, type Tone } from '../../library';
import { Avatar } from '../../ui/v6/Avatar';
import { T, TitleBar, v6 } from '../../ui/v6/kit';
import { useLook, useShell } from '../shell';
import { Label, SaveNotice, Swatch, textZoom } from './parts';

const TABS = [['avatars', 'library.avatars'], ['themes', 'library.themes'], ['palettes', 'library.colours'], ['fonts', 'library.fonts-tone']] as const;
const FONT_NAMES = [['rounded', 'personalise.rounded-default'], ['classic', 'personalise.classic-serif'], ['clean', 'personalise.clean-sans']] as const;
const TONE_NAMES = [['playful', 'common.playful'], ['friendly', 'personalise.friendly'], ['professional', 'personalise.professional']] as const;

export function Library() {
  const { lib, t, c, coach, chosen, change } = useLook(), shell = useShell(), { theme, palette, font, textScale, tone } = lib.look, main = c.main, avatar = chosen.avatar;
  const subject = coach.subjectName.toLowerCase();
  const inTone = (id: Tone) => createLibrary({ subject: coach.subject, lookSubject: coach.home, subjectName: coach.subjectName, release: lib.release, saved: { ...chosen, tone: id } });
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('avatars'), [width, setWidth] = useState(356);
  const ring = (on: boolean): ViewStyle => ({ borderColor: on ? main : c.line });
  const card: ViewStyle = { borderRadius: 22, borderWidth: 1, backgroundColor: c.chip, padding: 15 };
  const list: ViewStyle = { gap: 11, marginVertical: 11 };
  const note = (text: string) => <T size={13} color={c.muted}>{text}</T>;
  // V6's short line for each tone. A subject V6 did not draw uses its page headline.
  const tagline = (id: Tone) => {
    const words = inTone(id);
    if (id === 'professional') return words.text('library.tagline-professional', { subject });
    return ['drawing', 'phonetics', 'gymnastics', 'football'].includes(coach.subject) ? words.text(`library.tagline-${id}-${coach.subject}` as AppTextKey) : words.themeText('page.headline');
  };
  return <>
    <TitleBar title={t('library.library')} {...{ sub: t('library.subject-same-set-every-time', { subject: coach.subjectName }) }} onBack={shell.back} main={main} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[{ paddingTop: 6, paddingHorizontal: 16, paddingBottom: 22 }, textZoom(textScale)]}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 6, padding: 4, marginVertical: 10, borderRadius: 16, backgroundColor: c.segments }}>
        {TABS.map(([id, key]) => <Pressable key={id} accessibilityRole="button" accessibilityLabel={t(key)} aria-pressed={tab === id} onPress={() => setTab(id)}
          style={{ flex: 1, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 4, borderRadius: 12, backgroundColor: tab === id ? main : 'transparent' }}>
          <T size={11.5} weight={700} color={tab === id ? c.onMain : c.muted}>{t(key)}</T></Pressable>)}
      </View>
      <SaveNotice />
      {tab === 'avatars' && <>
        <View style={{ marginRight: 2 }}>{note(t('library.illustrated-generic-and-never-a-likeness-sub'))}</View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 8 }}>
          {LOOK.avatars.map(a => <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={a.name} aria-pressed={avatar === a.id} onPress={() => change({ avatar: a.id })}
            style={[{ width: '30%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 18, borderWidth: 1.5, backgroundColor: v6.card, boxShadow: avatar === a.id ? `0 0 0 2px ${main}33` : undefined }, ring(avatar === a.id)]}>
            <Avatar id={a.id} size={60} subject={theme.subject} accent={c.accent} /><T size={11.5} color={avatar === a.id ? c.ink : c.muted} style={{ textAlign: 'center' }}>{a.name}</T></Pressable>)}
        </View>
        {note(t('library.other-subjects-get-their-own-outfit-and-prop'))}
      </>}
      {tab === 'themes' && <>
        {note(t('library.chosen-by-what-you-teach'))}
        <View style={list} onLayout={e => setWidth(e.nativeEvent.layout.width - 2)}>
          {LOOK.themes.filter(x => x.subject === theme.subject).map(x => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`${x.name}, ${x.fits}`} aria-pressed={theme.id === x.id} onPress={() => change({ theme: x.id, palette: LOOK.palettes.find(p => p.subject === x.subject && p.default)!.id })}
            style={[card, { padding: 0, overflow: 'hidden' }, ring(theme.id === x.id)]}>
            <Swatch width={width} height={62} stops={[[0, x.colors.panelFrom], [0.5, x.colors.panelTo], [1, x.colors.activityFrom]]} />
            <View style={{ paddingVertical: 11, paddingHorizontal: 14 }}><T weight={700}>{x.name}</T>{note(t('library.fits', { fits: x.fits }))}</View></Pressable>)}
        </View>
      </>}
      {tab === 'palettes' && <>
        {note(t('library.colour-pairs'))}
        <View style={list}>
          {LOOK.palettes.filter(p => p.subject === palette.subject).map(p => <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.name} aria-pressed={palette.id === p.id} onPress={() => change({ theme: theme.id, palette: p.id })}
            style={[card, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }, ring(palette.id === p.id)]}>
            <T weight={700}>{p.name}</T>
            <View style={{ flexDirection: 'row', gap: 6 }}>{[p.main, p.accent].map(colour => <View key={colour} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: colour }} />)}</View></Pressable>)}
        </View>
      </>}
      {tab === 'fonts' && <>
        <Label title={t('library.font-style')} style={{ marginTop: 6, marginBottom: 0 }} />
        <View style={list}>
          {FONT_NAMES.map(([id, key]) => { const family = id === 'rounded' ? undefined : { fontFamily: LOOK.fonts.find(f => f.id === id)!.family };
            return <Pressable key={id} accessibilityRole="button" accessibilityLabel={t(key)} aria-pressed={font.id === id} onPress={() => change({ font: id })} style={[card, ring(font.id === id)]}>
              <T weight={700} style={family}>{t(key)}</T><T size={13} color={c.muted} style={family}>{t('library.font-sample', { subject: subject })}</T></Pressable>; })}
        </View>
        <Label title={t('library.tone')} style={{ marginTop: 5, marginBottom: 0 }} />
        <View style={list}>
          {TONE_NAMES.map(([id, key]) => <Pressable key={id} accessibilityRole="button" accessibilityLabel={t(key)} aria-pressed={tone === id} onPress={() => change({ tone: id })} style={[card, ring(tone === id)]}>
            <T weight={700}>{t(key)}</T>{note(`${inTone(id).toneText('today.greeting', { name: coach.name })} · ${tagline(id)}`)}</Pressable>)}
        </View>
      </>}
    </ScrollView>
  </>;
}
