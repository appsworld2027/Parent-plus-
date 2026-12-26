// V6-SCR-09 Make it yours. Every choice is a library id, saved to the coach (V6-R-39, 43).
import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { LOOK } from '../../library';
import { Btn, T } from '../../ui/v6/kit';
import { Card, GroupLabel, LaterLink, LinkCard, NamedChoice, PaletteChoice, Pill, ThemeChoice, Together } from '../../ui/v6/parts';
import { closer, useTight } from '../../ui/v6/dock';
import { useDockShown } from '../../ui/v6/toastPlace';
import { CharacterScene, CoachAvatar, Panel, useCharacter } from '../../ui/v6/pictures';
import { Page, useLook, useShell } from '../shell';
import { SaveNotice } from './SaveNotice';
import { useInTone } from './tagline';
import { WaysOn } from './WaysOn';

/** Back to the look the coach started with: nothing chosen. */
const ORIGINAL = { theme: null, palette: null, avatar: null, tone: null, font: null };
const TONES = [['playful', 'common.playful'], ['friendly', 'personalise.friendly'], ['professional', 'personalise.professional']] as const;
const FONTS = [['rounded', 'personalise.rounded-default'], ['classic', 'personalise.classic-serif'], ['clean', 'personalise.clean-sans']] as const;

export function Personalise() {
  const { lib, t, chosen, change } = useLook(), shell = useShell(), { theme, palette } = lib.look;
  const themes = LOOK.themes.filter(x => x.subject === theme.subject), palettes = LOOK.palettes.filter(x => x.subject === palette.subject);
  /** A new theme starts with its subject's first colours. */
  const first = (subject: string) => LOOK.palettes.find(p => p.subject === subject && p.default)!.id;
  return <Page title={t('common.make-it-yours')} sub={t('personalise.see-each-change')} right={<WaysOn />}>
    <SaveNotice />
    <Preview />
    <Group title={t('personalise.avatar')}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -15 }} contentContainerStyle={{ gap: 4, paddingTop: 2, paddingHorizontal: 11 }}>
        {LOOK.avatars.map(a => <NamedChoice key={a.id} name={a.name} on={chosen.avatar === a.id} onPress={() => change({ avatar: a.id })} picture={<CoachAvatar id={a.id} size={60} soft />} />)}
      </ScrollView>
    </Group>
    <Group title={t('personalise.theme-and-colours')}>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingTop: 2, paddingBottom: 8 }}>
        {themes.map(x => <ThemeChoice key={x.id} name={x.name} fits={x.fits} on={theme.id === x.id} colours={[x.colors.panelFrom, x.colors.panelTo, x.colors.activityFrom]} onPress={() => change({ theme: x.id, palette: first(x.subject) })} />)}
      </ScrollView>
      <GroupLabel right={palette.name}>{t('personalise.colour-palette')}</GroupLabel>
      <Colours>{palettes.map(p => <PaletteChoice key={p.id} main={p.main} accent={p.accent} label={p.name} on={palette.id === p.id} onPress={() => change({ theme: theme.id, palette: p.id })} />)}</Colours>
    </Group>
    <Group title={t('personalise.writing-style-and-tone')}>
      <Together>{TONES.map(([id, key]) => <Pill key={id} title={t(key)} on={chosen.tone === id} onPress={() => change({ tone: id })} />)}</Together>
      <Together style={{ marginTop: 8 }}>{FONTS.map(([id, key]) => <Pill key={id} below face={id} title={t(key)} on={chosen.font === id} onPress={() => change({ font: id })} />)}</Together>
    </Group>
    <Last><LinkCard top={11} title={t('personalise.browse-the-full-library')} sub={t('personalise.avatars-themes-palettes-fonts-and-tones-for')} onPress={() => shell.go('library')} /></Last>
    <Btn kind="main" title={t('personalise.continue-to-today')} onPress={() => shell.tab('today')} />
    <End><LaterLink top={14} title={t('personalise.reset-to-the-original-look')} onPress={() => change(ORIGINAL)} /></End>
  </Page>;
}
function Group({ title, children }: React.PropsWithChildren<{ title: string }>) { return <Card><T accessibilityRole="header" aria-level={3} size={16} weight={700} line={1.2} track={-0.01} style={{ marginBottom: 10 }}>{title}</T>{children}</Card>; }
/** V6's margins do not add up, the larger one counts: on a screen drawn closer (V6.5) the label's 4 is less than the 6 of the colours. */
function Colours({ children }: React.PropsWithChildren) { return <View style={{ flexDirection: 'row', gap: 12, marginTop: useTight() ? 2 : 0 }}>{children}</View>; }
/** The space to the button, which is not there while the button stands in the bar. */
function Last({ children }: React.PropsWithChildren) { const tight = useTight(), docked = useDockShown(); return <View pointerEvents="box-none" style={{ marginBottom: docked ? 0 : closer(11, tight) }}>{children}</View>; }
/** V6.5's closer screen has 2 under its last link, not 6. */
function End({ children }: React.PropsWithChildren) { return <View pointerEvents="box-none" style={{ marginBottom: useTight() ? -4 : 0 }}>{children}</View>; }
/** What the choices look like together: the panel of the coach's page with their own picture, avatar, greeting and headline (V6.4 CHG-05). */
function Preview() {
  const { lib, c, coach } = useLook(), { inTone, headline } = useInTone(), [high, setHigh] = useState(168), tight = useTight(), tone = lib.look.tone, who = useCharacter();
  return <Panel style={{ marginTop: 4, marginBottom: 12 - closer(11, tight) /* and the card's own */, minHeight: 168, borderRadius: 22, borderWidth: 1, borderColor: c.line }}><View testID="v6-look-preview" onLayout={e => setHigh(e.nativeEvent.layout.height)} style={{ minHeight: 166, justifyContent: 'center', paddingVertical: 18, paddingHorizontal: 16 }}>
    {who && <CharacterScene height={high} solid={0.62} />}
    <View style={{ maxWidth: 210 }}><View style={{ marginBottom: 10 }}><CoachAvatar size={48} /></View>
      <T size={14} weight={600} color={c.white}>{inTone(tone).toneText('today.greeting', { name: coach.name })}</T>
      <T size={23} weight={700} line={1.08} track={-0.02} color={c.white} style={{ marginTop: 3 }}>{headline(tone).split('\n').map((l, i) => <React.Fragment key={i}>{i > 0 && '\n'}{l}</React.Fragment>)}</T></View>
  </View></Panel>;
}
