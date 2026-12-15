// L13 mount 6b (lane sched, rows 4.07 and 4.10): the entry button on a scheduled class for "Need a different time?" (L12 #473).
// Behind the shared personalisedSpace flag: off or still loading renders nothing. The screen itself is a studio route.
import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '../../ui/Typography';
import { coachColors as c } from '../../ui/coachTheme';
import { useSpaceFlag } from './SpaceFlag';

export const TIME_TITLE = 'Need a different time?';
export function SpaceTimeEntry({ onOpen }: { onOpen: () => void }) {
  const flag = useSpaceFlag();
  if (!flag.ready || !flag.enabled) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel={TIME_TITLE} onPress={onOpen} style={s.btn}>
    <Text style={s.text}>{TIME_TITLE}</Text>
  </Pressable>;
}
const s = StyleSheet.create({
  btn: { minHeight: 44, borderRadius: 12, paddingHorizontal: 14, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: c.text },
  text: { color: c.text, fontWeight: '700' },
});
