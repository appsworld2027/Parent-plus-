// V6-SCR-09 Make it yours. Every choice is a library id, saved to the coach (V6-R-39, 43).
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { LOOK } from '../../library';
import { Avatar } from '../../ui/v6/Avatar';
import { Btn, STATUS_BAR, T, v6 } from '../../ui/v6/kit';
import { useLook, useShell } from '../shell';
import { Label, Pill, SaveNotice, Swatch, textZoom } from './parts';

export function Personalise() {
  const { lib, t, c, chosen, change } = useLook(), shell = useShell(), { theme, palette, font, textScale, tone } = lib.look, main = c.main, avatar = chosen.avatar;
  const first = (subject: string) => LOOK.palettes.find(p => p.subject === subject && p.default)!.id;
  const themes = LOOK.themes.filter(x => x.subject === theme.subject), palettes = LOOK.palettes.filter(p => p.subject === palette.subject);
  const size = LOOK.textSizes.find(s => s.scale === textScale)?.id;
  const row = { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 };
  return <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[{ paddingTop: STATUS_BAR + 6, paddingHorizontal: 16, paddingBottom: 22 }, textZoom(textScale)]}>
      <T accessibilityRole="header" size={24} weight={700} track={-0.02} style={{ marginTop: 4, marginBottom: 2 }}>{t('common.make-it-yours')}</T>
      <SaveNotice />
      <Label title={t('personalise.avatar')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 4, paddingBottom: 6 }}>
        {LOOK.avatars.map(a => <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={a.name} aria-pressed={avatar === a.id} onPress={() => change({ avatar: a.id })}
          style={{ width: 60, height: 64.6, alignItems: 'center', justifyContent: 'center', borderRadius: '50%', borderWidth: 2, borderColor: avatar === a.id ? main : 'transparent' }}><Avatar id={a.id} size={52} subject={theme.subject} accent={c.accent} /></Pressable>)}
      </ScrollView>
      <Label title={t('common.theme')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 2, paddingBottom: 8 }}>
        {themes.map(x => <Pressable key={x.id} accessibilityRole="button" accessibilityLabel={`${x.name}, ${x.fits}`} aria-pressed={theme.id === x.id} onPress={() => change({ theme: x.id, palette: first(x.subject) })}
          style={{ width: 122, justifyContent: 'center', borderRadius: 18, borderWidth: 1.5, borderColor: theme.id === x.id ? main : c.line, backgroundColor: v6.card, overflow: 'hidden' }}>
          <Swatch width={119} height={54} stops={[[0, x.colors.panelFrom], [0.5, x.colors.panelTo], [1, x.colors.activityFrom]]} />
          <View style={{ paddingVertical: 8, paddingHorizontal: 10 }}><T size={12} weight={700}>{x.name}</T><T size={10.5} weight={500} color={c.muted}>{x.fits}</T></View>
        </Pressable>)}
      </ScrollView>
      <Label title={t('personalise.colour-palette')} note={palette.name} />
      <View style={{ flexDirection: 'row', gap: 12, marginBottom: 8 }}>
        {palettes.map(p => <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.name} aria-pressed={palette.id === p.id} hitSlop={5} onPress={() => change({ theme: theme.id, palette: p.id })}
          style={{ width: 34, height: 34, borderRadius: 17, boxShadow: `0 0 0 1px ${c.line}` }}>
          <View style={{ borderRadius: 17, overflow: 'hidden' }}><Swatch width={34} height={34} stops={[[0, p.main], [0.5, p.main], [0.5, p.accent], [1, p.accent]]} /></View>
          {palette.id === p.id && <View pointerEvents="none" style={{ position: 'absolute', width: 34, height: 34, borderRadius: 17, borderWidth: 3, borderColor: c.white }} />}</Pressable>)}
      </View>
      <Label title={t('personalise.text-size')} style={{ marginTop: 8 }} />
      <View style={row}>{([['S', 'personalise.small'], ['M', 'personalise.medium'], ['L', 'personalise.large']] as const).map(([id, key]) =>
        <Pill key={id} title={t(key)} on={size === id} main={main} onPress={() => change({ textSize: id })} />)}</View>
      <Label title={t('personalise.writing-style-and-tone')} />
      <View style={row}>{([['playful', 'common.playful'], ['friendly', 'personalise.friendly'], ['professional', 'personalise.professional']] as const).map(([id, key]) =>
        <Pill key={id} title={t(key)} on={tone === id} main={main} onPress={() => change({ tone: id })} />)}</View>
      <View style={[row, { marginTop: 8 }]}>{([['rounded', 'personalise.rounded-default'], ['classic', 'personalise.classic-serif'], ['clean', 'personalise.clean-sans']] as const).map(([id, key]) =>
        <Pill key={id} title={t(key)} on={font.id === id} main={main} family={id === 'rounded' ? undefined : LOOK.fonts.find(f => f.id === id)!.family} onPress={() => change({ font: id })} />)}</View>
      <Pressable accessibilityRole="button" accessibilityLabel={t('personalise.browse-the-full-library')} onPress={() => shell.go('library')}
        style={{ marginTop: 14, marginBottom: 11, padding: 15, borderRadius: 22, borderWidth: 1, borderColor: c.line, backgroundColor: c.chip, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}><T size={17} weight={700} track={-0.01} line={1.2}>{t('personalise.browse-the-full-library')}</T><T size={13} color={c.muted}>{t('personalise.avatars-themes-palettes-fonts-and-tones-for')}</T></View>
        <T size={14}>›</T>
      </Pressable>
      <Btn kind="main" title={t('personalise.continue-to-today')} onPress={() => shell.tab('today')} style={{ backgroundColor: main }} />
      <Pressable accessibilityRole="button" accessibilityLabel={t('personalise.reset-to-the-original-look')} onPress={() => change({ theme: null, palette: null, avatar: null, tone: null, font: null, textSize: null })} style={{ alignSelf: 'center', marginTop: 14, marginBottom: 6, padding: 8 }}>
        <T size={12} color={c.muted} style={{ textDecorationLine: 'underline' }}>{t('personalise.reset-to-the-original-look')}</T></Pressable>
    </ScrollView>;
}
