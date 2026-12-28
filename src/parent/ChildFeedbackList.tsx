import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c, prototypeWeight } from '../ui/prototypeTheme';
import { localParts } from '../classes/model';
import { feedbackForChild, type ParentFeedback } from './model';
import { timelineCount, timelineGroups } from './timeline';

// Reviewed coach updates for ONE child, grouped by month. Reused by the Parent home (extras = reactions and media).
export function ChildFeedbackList({ feedback, childId, timezone, focusedId, failed = false, renderPicture, renderExtra }: { failed?: boolean; feedback: ParentFeedback[]; childId: string | undefined; timezone?: string | null; focusedId?: string | null; /** The card of a picture the coach shared; it says coach, class and caption itself. */ renderPicture?: (item: ParentFeedback) => React.ReactNode; renderExtra?: (item: ParentFeedback) => React.ReactNode }) {
  const rows = feedbackForChild(feedback, childId);
  if (!childId) return null;
  if (!rows.length && failed) return <Text style={s.muted}>Updates could not be loaded just now. Try again in a moment.</Text>;
  if (!rows.length) return <Text style={s.muted}>No updates yet. Reviewed updates from your coach appear here.</Text>;
  return <>
    <Text style={s.muted}>{timelineCount(rows.length)}</Text>
    {timelineGroups(rows, timezone).map(g => <React.Fragment key={g.key}>
      <Text accessibilityRole="header" style={s.overline}>{g.label}</Text>
      {g.items.map(item => <View key={item.id} style={[s.card, item.id === focusedId && { borderColor: c.mint, borderWidth: 2 }]}>
        {item.id === focusedId && <Text accessibilityRole="header" style={s.cardTitle}>Your shared class update</Text>}
        {item.snapshot.moment && renderPicture ? renderPicture(item) : <>
          <Text style={s.overline}>{item.snapshot.academy_name} · COACH FEEDBACK</Text>
          <Text style={s.cardTitle}>{item.snapshot.student_name}</Text>
          <Text style={s.text}>{item.snapshot.note}</Text>
        </>}
        <Text style={s.muted}>Reviewed {localParts(item.reviewed_at, timezone ?? 'Asia/Kolkata').date}</Text>
        {renderExtra?.(item)}
      </View>)}
    </React.Fragment>)}
  </>;
}
const s = StyleSheet.create({
  card: { padding: 14, borderRadius: 22, backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, gap: 11 },
  cardTitle: { fontSize: 13, lineHeight: 18.2, fontWeight: prototypeWeight(750), color: c.text }, text: { fontSize: 13, lineHeight: 19.5, color: c.text },
  muted: { fontSize: 11.5, lineHeight: 17.25, color: c.muted }, overline: { fontSize: 10, lineHeight: 14, fontWeight: prototypeWeight(800), letterSpacing: 0.5, color: c.sky },
});
