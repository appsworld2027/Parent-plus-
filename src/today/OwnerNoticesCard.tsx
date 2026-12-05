import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { loadOwnerNotices, markOwnerNoticeRead, type OwnerNotice } from './ownerNotices';

// Today, owner only (App.tsx mounts it for role Owner; RLS refuses everyone else). One row per unread urgent case: "Open case" goes to
// Support cases, "Mark as seen" clears it. Fails closed: on a read failure nothing is listed, only a quiet line. Keys are the notice ids.
export function OwnerNoticesCard({ academyId, onOpenCase, client = supabase }: { academyId: string; onOpenCase: () => void; client?: any }) {
  const [rows, setRows] = useState<OwnerNotice[] | null>(null), [failed, setFailed] = useState(false), [notes, setNotes] = useState<Record<string, string>>({}), busy = useRef(new Set<string>());
  useEffect(() => { let alive = true; setRows(null); setFailed(false);
    loadOwnerNotices(client, academyId).then(r => { if (alive) setRows(r); }).catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; }; }, [academyId, client]);
  if (failed) return <Text testID="owner-notices-error" style={s.quiet}>Could not check urgent cases</Text>;
  if (!rows?.length) return null;
  const seen = async (id: string) => {
    if (busy.current.has(id)) return; busy.current.add(id);
    const r = await markOwnerNoticeRead(client, id); busy.current.delete(id);
    if (r === 'marked' || r === 'already') { setRows(cur => (cur ?? []).filter(x => x.id !== id)); setNotes(({ [id]: _, ...rest }) => rest); return; }
    setNotes(cur => ({ ...cur, [id]: r === 'not_yours' ? 'This notice is not for your account.' : 'Could not mark it as seen. Try again.' }));
  };
  return <View testID="owner-notices" style={s.card}>
    {rows.map(n => <View key={`owner-notice-${n.id}`} testID="owner-notice" style={s.row}>
      <Text accessibilityRole="alert" style={s.title}>{`Urgent case ${n.reference} needs you`}</Text>
      <View style={s.actions}>
        <Pressable accessibilityRole="button" accessibilityLabel="Open case" onPress={onOpenCase} style={s.primary}><Text style={s.primaryLabel}>Open case</Text></Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Mark as seen" onPress={() => void seen(n.id)} style={s.secondary}><Text style={s.secondaryLabel}>Mark as seen</Text></Pressable>
      </View>
      {!!notes[n.id] && <Text style={s.error}>{notes[n.id]}</Text>}
    </View>)}
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: 18, padding: 14, gap: 10, borderWidth: 1, borderColor: c.rose, marginTop: 12 }, row: { gap: 8 },
  title: { fontSize: 15, fontWeight: '700', color: c.text }, actions: { flexDirection: 'row', gap: 8 },
  primary: { backgroundColor: c.sun, borderRadius: 12, paddingVertical: 9, paddingHorizontal: 14 }, primaryLabel: { fontSize: 13.5, fontWeight: '700', color: c.black },
  secondary: { borderRadius: 12, borderWidth: 1, borderColor: c.outline, paddingVertical: 9, paddingHorizontal: 14 }, secondaryLabel: { fontSize: 13.5, fontWeight: '600', color: c.text },
  quiet: { fontSize: 12, color: c.muted, marginTop: 8 }, error: { fontSize: 12.5, color: c.rose },
});
