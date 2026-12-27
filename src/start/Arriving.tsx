// What stands on the screen while a part of the app is on its way, and when it could not come: the same pages the app has always opened with, V6's own for the coach (V6-XSC-06) and the plain line elsewhere.
import React from 'react';
import { View } from 'react-native';
import { PlainCrash } from '../ErrorBoundary';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { coachV6 } from '../ui/v6/flag';
import { Opening } from '../v6/more/Opening';

type Props = { /** The part could not come: Try again. */ retry?: () => void };
export function PlainArriving({ words, retry }: Props & { words: string }) {
  if (retry) return <PlainCrash reference={null} onRetry={retry} />;
  return <View style={{ flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' }}><Text style={{ color: c.text }}>{words}</Text></View>;
}
export const ParentArriving = ({ retry }: Props) => <PlainArriving words="Loading Parent Plus…" retry={retry} />;
/** `academy`: the coach has one, so the app they are entering has its bars. */
export const CoachArriving = ({ academy, retry }: Props & { academy?: { timezone?: string } | null }) => coachV6() ? <Opening inside={!!academy} timeZone={academy?.timezone} retry={retry} /> : <PlainArriving words="Loading Coach Plus…" retry={retry} />;
