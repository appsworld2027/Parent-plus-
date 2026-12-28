// V6.6's two tiles without a picture, 84 high (Feedback, After class).
import React from 'react';
import { View } from 'react-native';
import { NO_REACH, T, Tap } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';

export function SmallTiles({ items, top = 11 }: { items: readonly { title: string; sub: string; onPress: () => void }[]; top?: number }) {
  const { c } = useLook();
  return <View style={{ flexDirection: 'row', gap: 9, marginVertical: top }}>{items.map(x => <Tap key={x.title} reach={NO_REACH} onPress={x.onPress} style={{ flex: 1, minWidth: 0, minHeight: 84, gap: 3, paddingVertical: 13, paddingHorizontal: 11, borderRadius: 20, borderWidth: 1, borderColor: c.line, backgroundColor: c.soft4 }}><T size={15} weight={700}>{x.title}</T>{!!x.sub && <T size={11} color={c.muted}>{x.sub}</T>}</Tap>)}</View>;
}
