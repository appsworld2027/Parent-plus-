// Classes: the week that could not be saved and was put aside, or that a broken-off save left half made (QA-DEF-14990, 14991). Nothing when nothing waits.
import React from 'react';
import { useLook } from '../../ui/v6/look';
import { LinkCard } from '../../ui/v6/parts';
import { useShell } from '../shell/context';
import { together, useKeptWeek, useWeekStore } from './store';

export function WaitingWeek({ user }: { user: string }) {
  const { t } = useLook(), shell = useShell(), known = useKeptWeek(user), { week, unfinished, making, unsure } = useWeekStore(user), waits = together(together(week, unfinished), unsure ? making : []);
  if (!known || !waits.length) return null;
  return <LinkCard title={t('b_review.not-finished')} sub={[...new Set(waits.map(s => s.name))].join(', ')} onPress={() => shell.go('b_review')} />;
}
