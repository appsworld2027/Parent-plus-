import React from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c, coachV4 as v4 } from '../ui/coachTheme';
import { voiceDraftsNeedsYou, voiceSafetyGlance, type PendingDraft } from '../voice/service';

// Needs-you row for pending voice-note drafts. Counts only: no child text, so it is safe on a shared screen.
export function VoiceDraftsRow({ drafts, onOpen }: { drafts: PendingDraft[]; onOpen: () => void }) {
  const row = voiceDraftsNeedsYou(drafts), glance = voiceSafetyGlance(drafts);
  if (!row) return null;
  // The safety glance is coach-only and never goes to parents: a second row so the tutor follows up personally.
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={`${row.title}. ${row.action}`} onPress={onOpen} style={s.row}>
      <Text style={s.title}>{row.title}</Text><Text style={s.action}>{row.action}</Text>
    </Pressable>
    {glance && <Pressable accessibilityRole="button" accessibilityLabel={`${glance.title}. ${glance.action}`} onPress={onOpen} style={s.row}>
      <Text style={s.title}>{glance.title}</Text><Text style={s.action}>{glance.action}</Text>
    </Pressable>}
  </>;
}
const s = StyleSheet.create({
  row: { minHeight: v4.size.tap, borderRadius: v4.radius.button, padding: 12, marginTop: 8, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border },
  title: { color: c.white, fontSize: 13.5, fontWeight: '700' }, action: { color: c.muted, fontSize: 12.5, marginTop: 2 },
});
