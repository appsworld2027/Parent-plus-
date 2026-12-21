// W2.2 personal hero (requirements 2.04, 3.03; W2.12 stage heroes). FB19 C13: no grey panel, no wordmark, no pack headline.
// The coach's photo sits on the LEFT with a small Edit button always right below it; on the right, small text (eyebrow, the
// stage line when it has one, "Hi <name>. <status>") and, before the profile is saved, the "Personalize" button. Class time adds
// "Continue class" and "Quick observations". Copy comes from compose.ts; this file only lays it out.
import React from 'react';
import { Pressable, View } from 'react-native';
import type { CoachTheme } from '../identity';
import { Text } from '../ui/Typography';
import { coachV4 as v4 } from '../ui/coachTheme';
import { AccentButton, Body, Eyebrow, TAP, type ArtRenderer } from './cardParts';
import type { PackCode } from '../curriculum';
import type { ApprovedAction, StageHero } from './types';

export function PersonalHero({ stage, theme, pack, art, plain, onAction, onMakeItYours, profileSaved }: {
  stage: StageHero; theme: CoachTheme; pack: PackCode; art?: ArtRenderer; plain?: boolean; onAction: (a: ApprovedAction) => void;
  onMakeItYours?: () => void; // opens the profile screen: the Personalize button (until Save) and the Edit button under the photo (always)
  profileSaved?: boolean; // after Save the Personalize button is gone for good; the Edit button stays
}) {
  const showArt = !plain && !!art;
  return <View accessibilityLabel={`${stage.eyebrow.toLowerCase()} hero`} style={{ marginTop: 10, gap: 10 }}>
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 14 }}>
      {showArt || onMakeItYours ? <View style={{ alignItems: 'center', gap: 6 }}>
        {showArt ? art!(`${pack}/hero`, 72) : null}
        {onMakeItYours ? <Pressable testID="edit-profile" accessibilityRole="button" accessibilityLabel="Edit your profile" onPress={onMakeItYours}
          style={{ minHeight: TAP, minWidth: TAP, paddingHorizontal: 14, borderRadius: v4.radius.button, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: theme.accent }}>
          <Text style={{ color: theme.accent, fontSize: 13, fontWeight: '800' }}>Edit</Text>
        </Pressable> : null}
      </View> : null}
      <View style={{ flex: 1, gap: 6 }}>
        <Eyebrow theme={theme}>{stage.eyebrow}</Eyebrow>
        {stage.title.length ? <Text accessibilityRole="header" style={{ color: theme.text, fontSize: 15, fontWeight: '800', lineHeight: 20 }}>{stage.title.join(' ')}</Text> : null}
        <Body theme={theme}>{stage.sub}</Body>
        {onMakeItYours && !profileSaved ? <Pressable accessibilityRole="button" accessibilityLabel="Personalize" onPress={onMakeItYours}
          style={{ minHeight: 48, minWidth: TAP, alignSelf: 'flex-start', paddingHorizontal: 16, borderRadius: v4.radius.button, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.accent }}>
          <Text style={{ color: theme.onAccent, fontSize: 15, fontWeight: '800' }}>Personalize</Text>
        </Pressable> : null}
      </View>
    </View>
    {stage.actions?.length ? <View style={{ gap: 8 }}>
      {stage.actions.map(a => <AccentButton key={a.label} theme={theme} label={a.label} onPress={() => onAction(a.action)} />)}
    </View> : null}
  </View>;
}
