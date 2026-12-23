// "Your teaching rhythm" (V6-R-18), as Today shows it: from the second week in a row, and never a word about a week that was missed.
import React from 'react';
import { View } from 'react-native';
import { Chip } from '../../ui/v6/kit';
import { useLook } from '../../ui/v6/look';
import { Between, Card, Label, Title, WeekDots } from '../../ui/v6/parts';
import type { Rhythm } from '../today/model';

const LETTERS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
export function RhythmCard({ rhythm }: { rhythm: Rhythm }) {
  const { t, lib, coach } = useLook(); if (rhythm.weeks < 2) return null;
  const week = t('common.done-of-planned-this-week', { done: rhythm.done, planned: rhythm.planned });
  return <Card><Between><View style={{ flexShrink: 1 }}><Label>{t('common.your-teaching-rhythm')}</Label><Title>{`🔥 ${lib.toneText('rhythm.title', { name: coach.name, weeks: rhythm.weeks })}`}</Title></View><Chip on title={week} /></Between>
    <WeekDots label={week} days={rhythm.days.map((d, i) => ({ letter: LETTERS[i], state: d === 'done' ? 'done' : d === 'due' ? 'planned' : 'free' }))} /></Card>;
}
