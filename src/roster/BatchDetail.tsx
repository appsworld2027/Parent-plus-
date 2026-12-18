// FB18 lane D: Batch detail screen (app feel). One stable entry for the home batch ribbon: component `BatchDetail`, route key BATCH_DETAIL_ROUTE.
// Presentational only: no new data fields. The caller passes what the old hero showed (count, place, instructor, fee) plus the existing sections as children.
import React from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { PrototypeIcon } from '../ui/PrototypeIcon';

export const BATCH_DETAIL_ROUTE = 'batch-detail';
export type BatchDetailStudent = { id: string; name: string; photoUrl?: string };
export type BatchSuggestion = { title: string; minutes: number };
export type BatchDetailProps = {
  name: string; room: string; instructor?: string; feeText?: string | null; students: BatchDetailStudent[]; loading?: boolean; locked?: boolean;
  suggestion?: BatchSuggestion | null; onUseSuggestion?: () => void;
  onSchedule?: () => void; onEdit?: () => void; onAddStudents?: () => void; onOpenStudent?: (id: string) => void; children?: React.ReactNode;
};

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
      <View style={s.badge}><PrototypeIcon name="users" size={30} color={c.black} /></View>
      <Text accessibilityRole="header" style={s.title}>{p.name}</Text>
      {p.loading ? <View accessibilityLabel="Loading batch" aria-busy={true} style={s.skeleton}><ActivityIndicator color={c.sky} /></View> : <>
        <View style={s.tiles}>
          <Tile icon="users" text={`${count} students`} />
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

    {!p.loading && !!p.suggestion && <View style={s.suggest}>
      <PrototypeIcon name="star" size={22} color={c.sky} />
      <View style={s.grow}><Text style={s.kicker}>Suggested activity</Text><Text style={s.suggestTitle}>{p.suggestion.title}</Text><Text style={s.muted}>{p.suggestion.minutes} min</Text></View>
      {p.onUseSuggestion && <Pressable accessibilityRole="button" accessibilityLabel={`Use ${p.suggestion.title}`} onPress={p.onUseSuggestion} style={s.use}><Text style={s.useText}>Use</Text></Pressable>}
    </View>}

    {!p.loading && <View style={s.section}>
      <View style={s.sectionHead}><Text style={s.sectionTitle}>Students</Text>
        {!!p.onAddStudents && <Pressable accessibilityRole="button" accessibilityLabel="Add students" disabled={p.locked} onPress={p.onAddStudents} style={s.add}><PrototypeIcon name="plus" size={18} color={c.black} /></Pressable>}
      </View>
      {count === 0 ? <Text style={s.muted}>No students yet</Text> : <View style={s.strip}>
        {p.students.map(st => <Pressable key={st.id} accessibilityRole="button" accessibilityLabel={`View profile for ${st.name}`} onPress={() => p.onOpenStudent?.(st.id)} style={s.student}>
          {st.photoUrl ? <Image accessibilityLabel={`Photo of ${st.name}`} source={{ uri: st.photoUrl }} style={s.avatar} /> : <View style={s.avatar}><Text style={s.initial}>{st.name.slice(0, 1).toUpperCase()}</Text></View>}
          <Text numberOfLines={1} style={s.studentName}>{st.name}</Text>
        </Pressable>)}
      </View>}
    </View>}

    {p.children}
  </View>;
}

const s = StyleSheet.create({
  root: { gap: 14 }, grow: { flex: 1, gap: 2 }, off: { opacity: 0.5 },
  hero: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 22, padding: 16, gap: 12, alignItems: 'center' },
  badge: { width: 64, height: 64, borderRadius: 32, backgroundColor: c.sky, alignItems: 'center', justifyContent: 'center' },
  title: { color: c.text, fontSize: 24, fontWeight: '700', letterSpacing: -0.8, textAlign: 'center' },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'center' },
  tile: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: c.raised, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8, minHeight: 36 },
  tileText: { color: c.text, fontSize: 12.5, fontWeight: '700' }, instructor: { color: c.muted, fontSize: 12.5 },
  skeleton: { minHeight: 60, alignItems: 'center', justifyContent: 'center' },
  actions: { flexDirection: 'row', gap: 10, alignSelf: 'stretch' },
  action: { flex: 1, minHeight: 44, borderRadius: 14, backgroundColor: c.white, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  actionText: { color: c.black, fontSize: 13.5, fontWeight: '800' },
  suggest: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.surface, borderWidth: 1, borderColor: c.sky, borderRadius: 18, padding: 14 },
  kicker: { color: c.sky, fontSize: 10, letterSpacing: 1.2, fontWeight: '800' }, suggestTitle: { color: c.text, fontSize: 15.5, fontWeight: '700' }, muted: { color: c.muted, fontSize: 12.5 },
  use: { minHeight: 44, minWidth: 56, borderRadius: 14, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 }, useText: { color: c.black, fontWeight: '800', fontSize: 13.5 },
  section: { backgroundColor: c.surface, borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 12 },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, sectionTitle: { color: c.text, fontSize: 15.5, fontWeight: '700' },
  add: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.white, alignItems: 'center', justifyContent: 'center' },
  strip: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 }, student: { width: 64, alignItems: 'center', gap: 4, minHeight: 44 },
  avatar: { width: 48, height: 48, borderRadius: 24, backgroundColor: c.sky, alignItems: 'center', justifyContent: 'center' }, initial: { color: c.black, fontWeight: '800', fontSize: 16 },
  studentName: { color: c.text, fontSize: 11.5, maxWidth: 64 },
});
