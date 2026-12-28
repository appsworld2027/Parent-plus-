import React, { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { ChildFeedbackList } from './ChildFeedbackList';
import { spaceSelects } from '../ui/spaceKey';
import { inboxTabs } from '../roster/families';
import type { ParentFeedback } from './model';

// Parent inbox minimum: this child's updates, schedule and receipts. Updates come from the child-scoped list; nothing for other children.
export function ParentInbox({ feedback, childId, childName, timezone, focusedId, failed = false, renderPicture, renderExtra, renderReceipts, renderSchedule }: { /** The updates could not be read, so nobody knows whether there are any. */ failed?: boolean; renderSchedule?: () => React.ReactNode; renderReceipts?: () => React.ReactNode; feedback: ParentFeedback[]; childId: string | undefined; childName: string; timezone?: string | null; focusedId?: string | null; renderPicture?: (item: ParentFeedback) => React.ReactNode; renderExtra?: (item: ParentFeedback) => React.ReactNode }) {
  const [tab, setTab] = useState<'updates' | 'schedule' | 'receipts'>('updates');
  const tabs = inboxTabs(), cur = tabs.find(t => t.key === tab)!;
  return <View style={s.wrap}>
    <View accessibilityRole="tablist" style={s.row}>{tabs.map(t => <Pressable key={t.key} accessibilityRole="tab" accessibilityState={{ selected: t.key === tab }} aria-selected={t.key === tab} onPress={() => setTab(t.key)} {...spaceSelects(() => setTab(t.key))} style={[s.tab, t.key === tab && s.on]}><Text style={s.label}>{t.label}</Text></Pressable>)}</View>
    {tab === 'schedule' && renderSchedule ? renderSchedule() : tab === 'receipts' && renderReceipts ? renderReceipts() : tab === 'updates' ? <ChildFeedbackList feedback={feedback} childId={childId} timezone={timezone} focusedId={focusedId} failed={failed} renderPicture={renderPicture} renderExtra={renderExtra} /> : <Text style={s.muted}>{cur.empty}</Text>}
    {tab === 'updates' && !childId && <Text style={s.muted}>Pick a child to see {childName ? `${childName}’s` : 'their'} updates.</Text>}
  </View>;
}
const s = StyleSheet.create({ wrap: { gap: 10 }, row: { flexDirection: 'row', gap: 8 }, tab: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 14, borderWidth: 1, borderColor: c.border }, on: { backgroundColor: c.surface }, label: { fontSize: 13.5, fontWeight: '800', color: c.text }, muted: { fontSize: 13, lineHeight: 20, color: c.muted } });
