// V6-SCR-31 Library: the fixed sets for the subject taught. Choosing here saves the same way as Make it yours.
import React, { useState } from 'react';
import { Pressable, ScrollView, View, type ViewStyle } from 'react-native';
import { LOOK, type Tone } from '../../library';
import { Avatar } from '../../ui/v6/Avatar';
import { Stage, T, TitleBar, v6 } from '../../ui/v6/kit';
import { useLook } from './LookProvider';
import { Label, SaveNotice, Swatch, textZoom } from './parts';

const TABS = [['avatars', 'library.avatars'], ['themes', 'library.themes'], ['palettes', 'library.colours'], ['fonts', 'library.fonts-tone']] as const;
const FONT_NAMES = [['rounded', 'personalise.rounded-default'], ['classic', 'personalise.classic-serif'], ['clean', 'personalise.clean-sans']] as const;
const TONE_NAMES = [['playful', 'common.playful'], ['friendly', 'personalise.friendly'], ['professional', 'personalise.professional']] as const;

export function Library({ onBack, coachName }: { onBack: () => void; coachName: string }) {
  const l = useLook(), lib = l.library, { theme, palette, avatar, font, textScale, tone } = l.look, main = palette.main;
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('avatars'), [width, setWidth] = useState(356);
  const chosen = (on: boolean): ViewStyle => ({ borderColor: on ? main : v6.line });
  const card: ViewStyle = { borderRadius: 22, borderWidth: 1, backgroundColor: v6.chipFill, padding: 15 };
  const list: ViewStyle = { gap: 11, marginVertical: 11 };
  const note = (text: string) => <T size={13} color={v6.muted}>{text}</T>;
  // V6's short line for each tone. A subject V6 did not draw uses its page headline.
  const tagline = (t: Tone) => {
    const words = l.inTone(t);
    if (t === 'professional') return words.text('library.tagline-professional', { subject: l.name.toLowerCase() });
    const key = `library.tagline-${t}-${l.subject}` as Parameters<typeof words.text>[0];
    return ['drawing', 'phonetics', 'gymnastics', 'football'].includes(l.subject) ? words.text(key) : words.themeText('page.headline');
  };
  return <Stage testID="v6-library" glow={theme.colors.glow} base={theme.colors.base}>
    <TitleBar title={lib.text('library.library')} sub={lib.text('library.subject-same-set-every-time')} onBack={onBack} main={main} />
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={[{ paddingTop: 6, paddingHorizontal: 16, paddingBottom: 22 }, textZoom(textScale)]}>
      <View accessibilityRole="tablist" style={{ flexDirection: 'row', gap: 6, padding: 4, marginVertical: 10, borderRadius: 16, backgroundColor: v6.field }}>
        {TABS.map(([id, key]) => <Pressable key={id} accessibilityRole="button" accessibilityLabel={lib.text(key)} aria-pressed={tab === id} onPress={() => setTab(id)}
          style={{ flexGrow: 1, alignItems: 'center', paddingVertical: 9, paddingHorizontal: 4, borderRadius: 12, backgroundColor: tab === id ? main : 'transparent' }}>
          <T size={11.5} weight={700} color={tab === id ? v6.onMain : v6.muted}>{lib.text(key)}</T></Pressable>)}
      </View>
      <SaveNotice look={l} />
      {tab === 'avatars' && <>
        {note(lib.text('library.illustrated-generic-and-never-a-likeness-sub'))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginVertical: 8 }}>
          {LOOK.avatars.map(a => <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={a.name} aria-pressed={avatar === a.id} onPress={() => l.choose({ avatar: a.id })}
            style={[{ width: '30%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 4, borderRadius: 18, borderWidth: 1.5, backgroundColor: v6.card, boxShadow: avatar === a.id ? `0 0 0 2px ${main}33` : undefined }, chosen(avatar === a.id)]}>
            <Avatar id={a.id} size={60} subject={theme.subject} accent={palette.accent} /><T size={11.5} color={avatar === a.id ? v6.ink : v6.muted} style={{ textAlign: 'center' }}>{a.name}</T></Pressable>)}
        </View>
        {note(lib.text('library.other-subjects-get-their-own-outfit-and-prop'))}
      </>}
      {tab === 'themes' && <>
        {note(lib.text('library.chosen-by-what-you-teach'))}
        <View style={list} onLayout={e => setWidth(e.nativeEvent.layout.width - 2)}>
          {LOOK.themes.filter(t => t.subject === theme.subject).map(t => <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`${t.name}, ${t.fits}`} aria-pressed={theme.id === t.id} onPress={() => l.choose({ theme: t.id })}
            style={[card, { padding: 0, overflow: 'hidden' }, chosen(theme.id === t.id)]}>
            <Swatch width={width} height={62} stops={[[0, t.colors.panelFrom], [0.5, t.colors.panelTo], [1, t.colors.activityFrom]]} />
            <View style={{ paddingVertical: 11, paddingHorizontal: 14 }}><T weight={700}>{t.name}</T>{note(lib.text('library.fits', { fits: t.fits }))}</View></Pressable>)}
        </View>
      </>}
      {tab === 'palettes' && <>
        {note(lib.text('library.colour-pairs'))}
        <View style={list}>
          {LOOK.palettes.filter(p => p.subject === palette.subject).map(p => <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={p.name} aria-pressed={palette.id === p.id} onPress={() => l.choose({ palette: p.id })}
            style={[card, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }, chosen(palette.id === p.id)]}>
            <T weight={700}>{p.name}</T>
            <View style={{ flexDirection: 'row', gap: 6 }}>{[p.main, p.accent].map(c => <View key={c} style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: c }} />)}</View></Pressable>)}
        </View>
      </>}
      {tab === 'fonts' && <>
        <Label title={lib.text('library.font-style')} style={{ marginBottom: 0 }} />
        <View style={list}>
          {FONT_NAMES.map(([id, key]) => { const family = id === 'rounded' ? undefined : { fontFamily: LOOK.fonts.find(f => f.id === id)!.family };
            return <Pressable key={id} accessibilityRole="button" accessibilityLabel={lib.text(key)} aria-pressed={font.id === id} onPress={() => l.choose({ font: id })} style={[card, chosen(font.id === id)]}>
              <T weight={700} style={family}>{lib.text(key)}</T><T size={13} color={v6.muted} style={family}>{lib.text('library.font-sample', { subject: l.name.toLowerCase() })}</T></Pressable>; })}
        </View>
        <Label title={lib.text('library.tone')} style={{ marginTop: 5, marginBottom: 0 }} />
        <View style={list}>
          {TONE_NAMES.map(([id, key]) => <Pressable key={id} accessibilityRole="button" accessibilityLabel={lib.text(key)} aria-pressed={tone === id} onPress={() => l.choose({ tone: id })} style={[card, chosen(tone === id)]}>
            <T weight={700}>{lib.text(key)}</T>{note(`${l.inTone(id).toneText('today.greeting', { name: coachName })} · ${tagline(id)}`)}</Pressable>)}
        </View>
      </>}
    </ScrollView>
  </Stage>;
}
