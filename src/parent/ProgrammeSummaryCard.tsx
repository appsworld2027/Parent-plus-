// 13.10 parent-friendly programme summary card (Parent app, behind the personalisedSpace flag). Reads only the approved parent path
// the Parent app already loads (get_parent_teaching_paths); shown in the app, never sent by WhatsApp or push.
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';
import { personalisedSpaceEnabled, spaceEnv, type SpaceFlagInput } from '../space';
import type { Stage } from '../teachingpath/path';
import { parentProgrammeSummary } from './programmeSummary';

export function ProgrammeSummaryCard({ flag, batchName, stages }: { flag?: SpaceFlagInput; batchName: string; stages: readonly Pick<Stage, 'name'>[] }) {
  if (!personalisedSpaceEnabled(flag ?? { env: spaceEnv(), prefs: null })) return null;
  const summary = parentProgrammeSummary(stages);
  if (!summary) return null;
  return <View style={s.card}><Text accessibilityRole="header" style={s.title}>{batchName}</Text><Text style={s.text}>{summary}</Text></View>;
}
const s = StyleSheet.create({
  card: { padding: 14, borderRadius: 22, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, gap: 6 },
  title: { fontSize: 13, lineHeight: 18.2, fontWeight: prototypeWeight(750), color: c.text }, text: { fontSize: 13, lineHeight: 19.5, color: c.text },
});
