// The heading of Students and Feedback. V6 sets these two without the tighter letters that Classes has (ScreenTitle), so they are 4 points wider.
import React, { useContext } from 'react';
import { View } from 'react-native';
import { T } from '../../ui/v6/kit';
import { Quiet } from '../../ui/v6/parts';
import { ScreenFailed } from '../../ui/v6/states';

export function Heading({ children, sub }: React.PropsWithChildren<{ sub?: string }>) {
  if (useContext(ScreenFailed).failed) return null; // V6 leaves only its own title then
  return <View style={{ marginTop: 8 }}><T accessibilityRole="header" aria-level={1} size={24} weight={700}>{children}</T>{!!sub && <Quiet style={{ marginTop: 2 }}>{sub}</Quiet>}</View>;
}
