import React from 'react';
import { Pressable, View } from 'react-native';
import { Text } from '../ui/Typography';
import { spaceChoiceLabel, type Space } from './spaces';
import { ui } from './ui';

// FB16 S4a-UI (D1, CP-A7): choose which space is open. Own space first (the list arrives in that order). With one space or none it renders
// nothing, so a coach with a single space sees exactly what they saw before.
export function SpaceSwitcher({ spaces, activeId, onSelect }: { spaces: readonly Space[]; activeId: string | null; onSelect: (id: string) => void }) {
  if (spaces.length < 2) return null;
  return <View accessibilityRole="menu" style={ui.card}>
    <Text accessibilityRole="header" style={ui.bold}>Your spaces</Text>
    <View style={ui.line}>{spaces.map(sp => { const on = sp.id === activeId, label = spaceChoiceLabel(sp);
      return <Pressable key={sp.id} accessibilityRole="button" accessibilityLabel={`Open ${label}`} accessibilityState={{ selected: on }} aria-pressed={on} onPress={() => { if (!on) onSelect(sp.id); }} style={[ui.chip, on && ui.chipOn]}><Text style={on ? ui.chipOnText : ui.softText}>{label}</Text></Pressable>; })}</View>
  </View>;
}
