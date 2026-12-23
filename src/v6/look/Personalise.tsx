// V6-SCR-09 Make it yours. Every choice is a library id; LookProvider saves it to the coach.
import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { LOOK } from '../../library';
import { Avatar } from '../../ui/v6/Avatar';
import { Btn, Stage, STATUS_BAR, T, v6 } from '../../ui/v6/kit';
import { useLook } from './LookProvider';
import { Label, Pill, SaveNotice, Swatch, textZoom } from './parts';

export function Personalise({ onDone, onLibrary }: { onDone: () => void; onLibrary: () => void }) {
  const l = useLook(), lib = l.library, { theme, palette, avatar, font, textScale, tone } = l.look, main = palette.main;
  const themes = LOOK.themes.filter(t => t.subject === theme.subject), palettes = LOOK.palettes.filter(p => p.subject === palette.subject);
  const size = LOOK.textSizes.find(s => s.scale === textScale)?.id;
  const row = { flexDirection: 'row' as const, flexWrap: 'wrap' as const, gap: 8 };
  return <Stage testID="v6-personalise" glow={theme.colors.glow} base={theme.colors.base}>
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[{ paddingTop: STATUS_BAR + 6, paddingHorizontal: 16, paddingBottom: 22 }, textZoom(textScale)]}>
      <T accessibilityRole="header" size={24} weight={700} track={-0.02} style={{ marginTop: 4, marginBottom: 2 }}>{lib.text('common.make-it-yours')}</T>
      <SaveNotice look={l} />
      <Label title={lib.text('personalise.avatar')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 4, paddingBottom: 8 }}>
        {LOOK.avatars.map(a => <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={a.name} aria-pressed={avatar === a.id} onPress={() => l.choose({ avatar: a.id })}
          style={{ padding: 2, borderRadius: 999, borderWidth: 2, borderColor: avatar === a.id ? main : 'transparent' }}><Avatar id={a.id} size={52} subject={theme.subject} accent={palette.accent} /></Pressable>)}
      </ScrollView>
      <Label title={lib.text('common.theme')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 2, paddingBottom: 8 }}>
        {themes.map(t => <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`${t.name}, ${t.fits}`} aria-pressed={theme.id === t.id} onPress={() => l.choose({ theme: t.id })}
          style={{ width: 122, borderRadius: 18, borderWidth: 1.5, borderColor: theme.id === t.id ? main : v6.line, backgroundColor: v6.card, overflow: 'hidden' }}>
          <Swatch width={119} height={54} stops={[[0, t.colors.panelFrom], [0.5, t.colors.panelTo], [1, t.colors.activityFrom]]} />
          <View style={{ paddingVertical: 8, paddingHorizontal: 10 }}><T size={12} weight={700}>{t.name}</T><T size={10.5} weight={500} color={v6.muted}>{t.fits}</T></View>
        </Pressable>)}
      </ScrollView>
      <Label title={lib.text('personalise.colour-palette')} note={palette.name} />
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 6, marginBottom: 8 }}>
        {palettes.map(p => <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.name} aria-pressed={palette.id === p.id} hitSlop={5} onPress={() => l.choose({ palette: p.id })}
          style={{ width: 34, height: 34, borderRadius: 17, borderWidth: 3, borderColor: palette.id === p.id ? '#fff' : 'transparent', overflow: 'hidden', boxShadow: `0 0 0 1px ${v6.line}` }}>
          <Swatch width={28} height={28} stops={[[0, p.main], [0.5, p.main], [0.5, p.accent], [1, p.accent]]} /></Pressable>)}
      </View>
      <Label title={lib.text('personalise.text-size')} style={{ marginTop: 8 }} />
      <View style={row}>{([['S', 'personalise.small'], ['M', 'personalise.medium'], ['L', 'personalise.large']] as const).map(([id, key]) =>
        <Pill key={id} title={lib.text(key)} on={size === id} main={main} onPress={() => l.choose({ textSize: id })} />)}</View>
      <Label title={lib.text('personalise.writing-style-and-tone')} />
      <View style={row}>{([['playful', 'common.playful'], ['friendly', 'personalise.friendly'], ['professional', 'personalise.professional']] as const).map(([id, key]) =>
        <Pill key={id} title={lib.text(key)} on={tone === id} main={main} onPress={() => l.choose({ tone: id })} />)}</View>
      <View style={[row, { marginTop: 8 }]}>{([['rounded', 'personalise.rounded-default'], ['classic', 'personalise.classic-serif'], ['clean', 'personalise.clean-sans']] as const).map(([id, key]) =>
        <Pill key={id} title={lib.text(key)} on={font.id === id} main={main} family={id === 'rounded' ? undefined : LOOK.fonts.find(f => f.id === id)!.family} onPress={() => l.choose({ font: id })} />)}</View>
      <Pressable accessibilityRole="button" accessibilityLabel={lib.text('personalise.browse-the-full-library')} onPress={onLibrary}
        style={{ marginTop: 14, marginBottom: 11, padding: 15, borderRadius: 22, borderWidth: 1, borderColor: v6.line, backgroundColor: v6.chipFill, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <View style={{ flex: 1 }}><T size={17} weight={700} track={-0.01} line={1.2}>{lib.text('personalise.browse-the-full-library')}</T><T size={13} color={v6.muted}>{lib.text('personalise.avatars-themes-palettes-fonts-and-tones-for')}</T></View>
        <T size={14}>›</T>
      </Pressable>
      <Btn kind="main" title={lib.text('personalise.continue-to-today')} onPress={onDone} style={{ backgroundColor: main }} />
      <Pressable accessibilityRole="button" accessibilityLabel={lib.text('personalise.reset-to-the-original-look')} onPress={l.reset} style={{ alignSelf: 'center', marginTop: 14, marginBottom: 6, padding: 8 }}>
        <T size={12} color={v6.muted} style={{ textDecorationLine: 'underline' }}>{lib.text('personalise.reset-to-the-original-look')}</T></Pressable>
    </ScrollView>
  </Stage>;
}
