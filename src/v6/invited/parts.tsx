// Two pieces only these screens draw: the progress bar without names (V6-SCR-11 and 12) and the quiet chip in "Not right?".
import React from 'react';
import { View } from 'react-native';
import { T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';

/** `below` is 0 when a card follows: in V6 the two margins collapse into the card's own. */
export function Seg({ at, label, below = 6 }: { at: number; label: string; below?: number }) {
  const { c } = useLook();
  return <View accessibilityRole="progressbar" accessibilityLabel={label} aria-valuemin={1} aria-valuemax={3} aria-valuenow={at} style={{ flexDirection: 'row', gap: 6, marginTop: 10, marginBottom: below }}>
    {[1, 2, 3].map(i => <View key={i} style={{ flex: 1, height: 6, borderRadius: 6, backgroundColor: i <= at ? c.main : c.track }} />)}
  </View>;
}
export function QuietChip({ title, onPress, disabled }: { title: string; onPress: () => void; disabled?: boolean }) {
  const { c } = useLook();
  return <Tap reach={{ top: 6.5, right: 6, bottom: 6.5, left: 0 }} accessibilityLabel={title} accessibilityState={{ disabled }} disabled={disabled} onPress={onPress} style={{ maxWidth: '100%', paddingVertical: 7, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.line, backgroundColor: c.chip, marginTop: 3, marginRight: 4 }}>
    <T size={12.5} weight={600} color={c.muted}>{title}</T></Tap>;
}
