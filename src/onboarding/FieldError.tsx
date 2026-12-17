// FB16 UX: an error sits directly under the field to fix: red text on light yellow, a line of text and never a button-sized block.
import React from 'react';
import { StyleSheet } from 'react-native';
import { Text } from '../ui/Typography';
export function FieldError({ message }: { message?: string | null }) {
  if (!message) return null;
  return <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.error}>{message}</Text>;
}
const s = StyleSheet.create({ error: { color: '#B3261E', backgroundColor: '#FFF4C2', paddingVertical: 4, paddingHorizontal: 8, borderRadius: 6, fontSize: 12, lineHeight: 16, alignSelf: 'flex-start' } });
