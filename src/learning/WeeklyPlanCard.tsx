// Weekly parent communication plan card (W4 lane L11; requirement 14.06). Prototype route 'feedback' card "This week’s
// family updates (suggestions)". Suggestions only: no send control here; each update is written and approved per child
// and sent in the app. A theme that names a child is held back (groupTextError). Behind the personalisedSpace flag.
import React, { useMemo } from 'react';
import { personalisedSpaceEnabled, spaceEnv, type SpaceFlagInput } from '../space';
import type { WeeklyInput } from './weeklySuggestions';
import { GROUP_HELD, weeklyPlanView } from './familyView';
import { Body, Card, Small } from './familyParts';

export function WeeklyPlanCard({ flag, input, childNames }: { flag?: SpaceFlagInput; input: WeeklyInput; childNames: string[] }) {
  const enabled = personalisedSpaceEnabled(flag ?? { env: spaceEnv(), prefs: null });
  const view = useMemo(() => enabled ? weeklyPlanView(input, childNames) : null, [enabled, input, childNames]);
  if (!view) return null;
  return <Card title="This week’s family updates (suggestions)">
    <Small>Suggestions only. Each update is approved per child and sent in the app.</Small>
    {!view.ok ? <Body alert>{view.message}</Body>
      : !input.hasChildren ? <Body>Add a student first. Family updates are planned per child.</Body>
      : view.items.map(i => <Body key={i.day}>{`${i.day}: ${i.text}`}</Body>)}
    {view.ok && view.held ? <Body>{GROUP_HELD}</Body> : null}
  </Card>;
}
