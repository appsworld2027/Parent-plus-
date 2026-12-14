// Parent experience preview, coach side (W4 lane L11; requirement 14.08). Follows the V4 "what this parent sees" view
// (src/roster/PviewScreen.tsx): nothing unless the family is connected; then only this child's approved in-app items.
// Items that name another child (or group text that names any child) are held back and counted. Behind the flag.
import React, { useMemo } from 'react';
import { View } from 'react-native';
import { personalisedSpaceEnabled, spaceEnv, type SpaceFlagInput } from '../space';
import type { FamilyStatus } from '../roster/families';
import type { PreviewItem } from './homePractice';
import { safeParentPreview, type FamilyStudent } from './familyView';
import { Body, Card, Small } from './familyParts';

type Props = { flag?: SpaceFlagInput; child: FamilyStudent; items: readonly PreviewItem[]; status: FamilyStatus; students: FamilyStudent[] };

export function ParentPreviewCard({ flag, child, items, status, students }: Props) {
  const enabled = personalisedSpaceEnabled(flag ?? { env: spaceEnv(), prefs: null });
  const p = useMemo(() => enabled ? safeParentPreview(child.id, items, status, students) : null, [enabled, child.id, items, status, students]);
  if (!p) return null;
  return <Card title={p.label}>
    {!p.connected ? <Body>{p.message}</Body> : <>
      {p.empty ? <Body>{`Nothing approved for ${child.name} yet.`}</Body> : null}
      {p.items.map((i, n) => <View key={`${n}-${i.kind}`} {...({ dataSet: { previewItem: i.kind } } as object)}><Small>{i.kind === 'homePractice' ? 'Home practice' : i.kind === 'theme' ? 'Class update' : 'Feedback'}</Small><Body>{i.text}</Body></View>)}
      {p.held ? <Small>{`${p.held} ${p.held === 1 ? 'item' : 'items'} held back because it seems to name another child.`}</Small> : null}
    </>}
  </Card>;
}
