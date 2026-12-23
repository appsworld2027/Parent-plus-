// One class on Your week and under "Added so far": V6's own row, whose second line is half a point smaller than a list row's.
import React from 'react';
import { View } from 'react-native';
import { T } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';

export function ClassLine({ name, when, side }: { name: string; when: string; side?: React.ReactNode }) {
  const { c } = useLook();
  return <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: c.line }}>
    <View style={{ flex: 1 }}><T weight={700}>{name}</T><T size={12.5} color={c.muted}>{when}</T></View>{side}
  </View>;
}
