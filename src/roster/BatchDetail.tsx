// FB18 lane D: Batch detail screen (app feel). One stable entry for the home batch ribbon: component `BatchDetail`, route key BATCH_DETAIL_ROUTE.
// Presentational only: no new data fields. The caller passes what the old hero showed (count, place, instructor, fee) plus the existing sections as children.
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { PrototypeIcon } from '../ui/PrototypeIcon';

export const BATCH_DETAIL_ROUTE = 'batch-detail';
export type BatchDetailStudent = { id: string; name: string };
export const MIN_TARGET = 44;
export type BatchSuggestion = { title: string; minutes: number };
export type BatchDetailProps = {
  name: string; room: string; instructor?: string; feeText?: string | null; students: BatchDetailStudent[]; studentsSlot?: React.ReactNode; loading?: boolean; locked?: boolean;
  suggestion?: BatchSuggestion | null; onUseSuggestion?: () => void; useLabel?: string;
  onSchedule?: () => void; onEdit?: () => void; onAddStudents?: () => void; children?: React.ReactNode;
  // FB19 C29: a batch that is not set up shows what is missing, one add action each, and one "Set it up". Absent or empty = set up.
  setup?: { missing: BatchSetupItem[]; onSetItUp?: () => void };
};
export type BatchSetupItem = { key: 'students' | 'fees' | 'location' | 'schedule'; text: string; onPress?: () => void };

function Tile({ icon, text }: { icon: string; text: string }) {
  return <View style={s.tile}><PrototypeIcon name={icon} size={18} color={c.sky} /><Text style={s.tileText}>{text}</Text></View>;
}
function Action({ icon, label, text, onPress, disabled }: { icon: string; label: string; text: string; onPress: () => void; disabled?: boolean }) {
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.action, disabled && s.off]}>
    <PrototypeIcon name={icon} size={20} color={c.black} /><Text style={s.actionText}>{text}</Text></Pressable>;
}

export function BatchDetail(p: BatchDetailProps) {
  const count = p.students.length;
  return <View style={s.root}>
    <View style={s.hero}>
      <Text accessibilityRole="header" style={s.title}>{p.name}</Text>
      {p.loading ? <View accessibilityLabel="Loading batch" aria-busy={true} style={s.skeleton}><ActivityIndicator color={c.sky} /></View> : <>
        <View style={s.tiles}>
          <Tile icon="users" text={`${count} ${count === 1 ? 'student' : 'students'}`} />
          <Tile icon="pin" text={p.room || 'Location not set'} />
          {!!p.feeText && <Tile icon="wallet" text={p.feeText} />}
        </View>
        {!!p.instructor?.trim() && <Text style={s.instructor}>Instructor: {p.instructor.trim()}</Text>}
        {(p.onSchedule || p.onEdit) && <View style={s.actions}>
          {p.onSchedule && <Action icon="cal" label="Schedule a class for this batch" text="Schedule" disabled={p.locked} onPress={p.onSchedule} />}
          {p.onEdit && <Action icon="tag" label={`Edit ${p.name}`} text="Edit" disabled={p.locked} onPress={p.onEdit} />}
        </View>}
      </>}
    </View>

    {!p.loading && !!p.setup?.missing.length && <View style={s.section}>
      <Text style={s.sectionTitle}>Set up this batch</Text>
      {p.setup.missing.map(m => m.onPress ? <Pressable key={m.key} accessibilityRole="button" accessibilityLabel={`Set up: ${m.text.toLowerCase()}`} accessibilityState={{ disabled: !!p.locked }} disabled={p.locked} onPress={m.onPress} style={[s.setupRow, p.locked && s.off]}><PrototypeIcon name="plus" size={16} color={c.black} /><Text style={s.actionText}>{m.text}</Text></Pressable> : <Text key={m.key} style={s.muted}>{m.text}</Text>)}
      {!!p.setup.onSetItUp && <Pressable accessibilityRole="button" accessibilityLabel="Set it up" accessibilityState={{ disabled: !!p.locked }} disabled={p.locked} onPress={p.setup.onSetItUp} style={[s.use, p.locked && s.off]}><Text style={s.useText}>Set it up</Text></Pressable>}
    </View>}

    {!p.loading && !!p.suggestion && <View style={s.suggest}>
      <PrototypeIcon name="star" size={22} color={c.sky} />
      <View style={s.grow}><Text style={s.kicker}>Suggested activity</Text><Text style={s.suggestTitle}>{p.suggestion.title}</Text><Text style={s.muted}>{p.suggestion.minutes} min</Text></View>
      {p.onUseSuggestion && <Pressable accessibilityRole="button" accessibilityLabel={`${p.useLabel ?? 'Use'} ${p.suggestion.title}`} onPress={p.onUseSuggestion} style={s.use}><Text style={s.useText}>{p.useLabel ?? 'Use'}</Text></Pressable>}
    </View>}

    {!p.loading && <View style={s.section}>
      <View style={s.sectionHead}><Text style={s.sectionTitle}>Students</Text>
        {!!p.onAddStudents && <Pressable accessibilityRole="button" accessibilityLabel="Add existing students" disabled={p.locked} onPress={p.onAddStudents} style={s.add}><PrototypeIcon name="plus" size={18} color={c.black} /></Pressable>}
      </View>
      {count === 0 && <Text style={s.muted}>No students yet</Text>}
      {p.studentsSlot}
    </View>}

    {p.children}
  </View>;
}

const s = StyleSheet.create({
  root: { gap: 14 }, grow: { flex: 1, gap: 2 }, off: { opacity: 0.5 },
  hero: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 12, gap: 8, alignItems: 'flex-start' },
  title: { color: c.text, fontSize: 18, fontWeight: '700', letterSpacing: -0.4 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.raised, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 6, minHeight: 32 },
  tileText: { color: c.text, fontSize: 12, fontWeight: '700' }, setupRow: { minHeight: MIN_TARGET, borderRadius: 14, backgroundColor: c.white, flexDirection: 'row', gap: 8, alignItems: 'center', paddingHorizontal: 12 }, instructor: { color: c.muted, fontSize: 12.5 },
  skeleton: { minHeight: 60, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  action: { flex: 1, minHeight: MIN_TARGET, borderRadius: 14, backgroundColor: c.white, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  actionText: { color: c.black, fontSize: 13.5, fontWeight: '800' },
  suggest: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.sky, borderRadius: 18, padding: 14 },
  kicker: { color: c.sky, fontSize: 10, letterSpacing: 1.2, fontWeight: '800' }, suggestTitle: { color: c.text, fontSize: 15.5, fontWeight: '700' }, muted: { color: c.muted, fontSize: 12.5 },
  use: { minHeight: MIN_TARGET, minWidth: MIN_TARGET, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 }, useText: { color: c.black, fontWeight: '800', fontSize: 13.5 },
  section: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionTitle: { color: c.text, fontSize: 15.5, fontWeight: '700' },
  add: { width: MIN_TARGET, height: MIN_TARGET, borderRadius: 22, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
});
