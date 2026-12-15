// L13 mount 5: "Your answers for parents" (V4+ prototype identity card → route 'faqEdit'), the coach FAQ editor of lane L8
// (PR #491; 10.08). Hidden for an academy-employed coach: the academy owner publishes the page (16.10; prototype
// academyCoach()). Both pieces render nothing unless the shared personalisedSpace flag is on.
import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { FaqEditor } from '../../faq/ui';
import type { FaqRpcClient } from '../../faq';
import { Text } from '../../ui/Typography';
import { coachColors as c } from '../../ui/coachTheme';
import { sharingEntitlements } from '../../sharing/entitlements';
import { useSpaceFlag } from './SpaceFlag';

export const FAQ_TITLE = 'Your answers for parents';
export const FAQ_SUBTITLE = 'What the page FAQ says when parents ask';

export function SpaceFaqEntry({ role, onOpen }: { role: 'owner' | 'admin' | 'coach'; onOpen: () => void }) {
  const flag = useSpaceFlag();
  if (!flag.ready || !flag.enabled || !sharingEntitlements(role).identityAssets) return null;
  return <Pressable accessibilityRole="button" accessibilityLabel={FAQ_TITLE} onPress={onOpen} style={({ pressed }) => [s.row, pressed && { opacity: 0.75 }]}>
    <View style={s.grow}><Text style={s.title}>{FAQ_TITLE}</Text><Text style={s.sub}>{FAQ_SUBTITLE}</Text></View>
    <Text style={s.chev}>›</Text>
  </Pressable>;
}

export function FaqHost({ client }: { client: FaqRpcClient }) {
  const flag = useSpaceFlag();
  return flag.ready && flag.enabled ? <FaqEditor enabled client={client} /> : null;
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingVertical: 10, paddingHorizontal: 12, borderRadius: 14, backgroundColor: c.raised },
  grow: { flex: 1, gap: 2 }, title: { color: c.white, fontSize: 13.5, fontWeight: '700' }, sub: { color: c.muted, fontSize: 12.5, lineHeight: 18 },
  chev: { color: c.muted, fontSize: 20, fontWeight: '700' },
});
