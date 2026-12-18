// W2.2 personal hero (requirements 2.04, 3.03; W2.12 stage heroes). Shows the composed StageHero: eyebrow, headline (second
// line in the theme accent), "Hi <name>. <status>", the coach's avatar and a small Coach Plus wordmark. Class time adds
// "Continue class" and "Quick observations". Copy comes from compose.ts; this file only lays it out.
import React from 'react';
import { Pressable, View } from 'react-native';
import type { CoachTheme } from '../identity';
import { Text } from '../ui/Typography';
import { coachV4 as v4 } from '../ui/coachTheme';
import { AccentButton, Body, Eyebrow, TAP, type ArtRenderer } from './cardParts';
import type { PackCode } from '../curriculum';
import type { ApprovedAction, StageHero } from './types';

export function PersonalHero({ stage, theme, pack, art, plain, onAction, onMakeItYours }: {
  stage: StageHero; theme: CoachTheme; pack: PackCode; art?: ArtRenderer; plain?: boolean; onAction: (a: ApprovedAction) => void;
  onMakeItYours?: () => void; // FB18 B: the button sits inside the panel, right below the avatar (absent once the profile is saved)
}) {
  const [first, ...rest] = stage.title;
  return <View accessibilityLabel={`${stage.eyebrow.toLowerCase()} hero`} style={{ borderRadius: v4.radius.card, marginTop: 10, padding: 12, backgroundColor: theme.raised, gap: 6 }}>
    <Text accessibilityLabel="Coach Plus" style={{ color: theme.muted, fontSize: 11, fontWeight: '800' }}>coach<Text style={{ color: theme.accent, fontSize: 11, fontWeight: '800' }}>plus.</Text></Text>
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8 }}>
      <View style={{ flex: 1, gap: 6 }}>
        <Eyebrow theme={theme}>{stage.eyebrow}</Eyebrow>
        <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 22, fontWeight: '800', lineHeight: 26 }}>
          {first}{rest.length ? <Text style={{ color: theme.accent, fontSize: 22, fontWeight: '800' }}>{`\n${rest.join(' ')}`}</Text> : null}
        </Text>
        <Body theme={theme}>{stage.sub}</Body>
      </View>
      {(!plain && art) || onMakeItYours ? <View style={{ alignItems: 'center', gap: 6 }}>
        {!plain && art ? art(`${pack}/hero`, 72) : null}
        {onMakeItYours ? <Pressable accessibilityRole="button" accessibilityLabel="Make it yours" onPress={onMakeItYours}
          style={{ minHeight: 48, minWidth: TAP, paddingHorizontal: 16, borderRadius: v4.radius.button, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accent }}>
          <Text style={{ color: theme.onAccent, fontSize: 15, fontWeight: '800' }}>Make it yours</Text>
        </Pressable> : null}
      </View> : null}
    </View>
    {stage.actions?.length ? <View style={{ gap: 8 }}>
      {stage.actions.map(a => <AccentButton key={a.label} theme={theme} label={a.label} onPress={() => onAction(a.action)} />)}
    </View> : null}
  </View>;
}
