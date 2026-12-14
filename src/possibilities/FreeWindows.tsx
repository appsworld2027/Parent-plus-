// Requirement 6.01 (UI): free blocks of 60+ minutes in the coach's Coach Plus schedule, under the honest label. Never
// "availability": the coach may be busy elsewhere (P4). Windows come from freeWindows(); this file only lays them out.
import React from 'react';
import { View } from 'react-native';
import type { CoachTheme } from '../identity';
import { FREE_WINDOW_LABEL } from './freeWindows';
import type { FreeWindow } from './types';
import { Body, Card, Heading } from './Parts';

export function FreeWindows({ windows, theme }: { windows: FreeWindow[]; theme: CoachTheme }) {
  return <Card theme={theme}>
    <Heading theme={theme}>{FREE_WINDOW_LABEL}</Heading>
    {windows.length
      ? <View style={{ gap: 2 }}>
          {windows.map(w => <View key={`${w.day}-${w.from}`}><Body theme={theme} strong>{`${w.day} ${w.from}–${w.to}`}</Body></View>)}
        </View>
      : <Body theme={theme}>No free block of an hour or more between 07:00 and 20:00 in your Coach Plus schedule.</Body>}
    <Body theme={theme}>You may be busy at these times; we only see your Coach Plus schedule.</Body>
  </Card>;
}
