// V6-SCR-09 Make it yours. Every choice is a library id, saved to the coach (V6-R-39, 43).
import React from 'react';
import { ScrollView, View } from 'react-native';
import { LOOK } from '../../library';
import { Btn, T } from '../../ui/v6/kit';
import { GroupLabel, LaterLink, LinkCard, PaletteChoice, Pill, RoundChoice, ThemeChoice, Together } from '../../ui/v6/parts';
import { CoachAvatar } from '../../ui/v6/pictures';
import { FullScreen, useLook, useShell } from '../shell';
import { SaveNotice } from './SaveNotice';

/** Back to the look the coach started with: nothing chosen. */
const ORIGINAL = { theme: null, palette: null, avatar: null, tone: null, font: null, textSize: null };
const SIZES = [['S', 'personalise.small'], ['M', 'personalise.medium'], ['L', 'personalise.large']] as const;
const TONES = [['playful', 'common.playful'], ['friendly', 'personalise.friendly'], ['professional', 'personalise.professional']] as const;
const FONTS = [['rounded', 'personalise.rounded-default'], ['classic', 'personalise.classic-serif'], ['clean', 'personalise.clean-sans']] as const;

export function Personalise() {
  const { lib, t, chosen, change } = useLook(), shell = useShell(), { theme, palette } = lib.look;
  const themes = LOOK.themes.filter(x => x.subject === theme.subject), palettes = LOOK.palettes.filter(x => x.subject === palette.subject);
  /** A new theme starts with its subject's first colours. */
  const first = (subject: string) => LOOK.palettes.find(p => p.subject === subject && p.default)!.id;
  return <FullScreen>
    <T accessibilityRole="header" size={24} weight={700} track={-0.02} style={{ marginTop: 4, marginBottom: 2 }}>{t('common.make-it-yours')}</T>
    <SaveNotice />
    <GroupLabel>{t('personalise.avatar')}</GroupLabel>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 4, paddingBottom: 6 }}>
      {LOOK.avatars.map(a => <RoundChoice key={a.id} label={a.name} on={chosen.avatar === a.id} onPress={() => change({ avatar: a.id })} picture={<CoachAvatar id={a.id} size={52} soft whole />} />)}
    </ScrollView>
    <GroupLabel>{t('common.theme')}</GroupLabel>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 2, paddingBottom: 8 }}>
      {themes.map(x => <ThemeChoice key={x.id} name={x.name} fits={x.fits} on={theme.id === x.id} colours={[x.colors.panelFrom, x.colors.panelTo, x.colors.activityFrom]} onPress={() => change({ theme: x.id, palette: first(x.subject) })} />)}
    </ScrollView>
    <GroupLabel right={palette.name}>{t('personalise.colour-palette')}</GroupLabel>
    <View style={{ flexDirection: 'row', gap: 12, marginBottom: 8 }}>
      {palettes.map(p => <PaletteChoice key={p.id} main={p.main} accent={p.accent} label={p.name} on={palette.id === p.id} onPress={() => change({ theme: theme.id, palette: p.id })} />)}
    </View>
    <GroupLabel top={8}>{t('personalise.text-size')}</GroupLabel>
    <Together>{SIZES.map(([id, key]) => <Pill key={id} title={t(key)} on={chosen.textSize === id} onPress={() => change({ textSize: id })} />)}</Together>
    <GroupLabel>{t('personalise.writing-style-and-tone')}</GroupLabel>
    <Together>{TONES.map(([id, key]) => <Pill key={id} title={t(key)} on={chosen.tone === id} onPress={() => change({ tone: id })} />)}</Together>
    <Together style={{ marginTop: 8 }}>{FONTS.map(([id, key]) => <Pill key={id} below face={id} title={t(key)} on={chosen.font === id} onPress={() => change({ font: id })} />)}</Together>
    <View pointerEvents="box-none" style={{ marginBottom: 11 }}><LinkCard top={14} title={t('personalise.browse-the-full-library')} sub={t('personalise.avatars-themes-palettes-fonts-and-tones-for')} onPress={() => shell.go('library')} /></View>
    <Btn kind="main" title={t('personalise.continue-to-today')} onPress={() => shell.tab('today')} />
    <LaterLink top={14} title={t('personalise.reset-to-the-original-look')} onPress={() => change(ORIGINAL)} />
  </FullScreen>;
}
