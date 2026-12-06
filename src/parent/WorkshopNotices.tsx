import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import type { CoachLink } from './model';
import { loadWorkshopNotices, type NoticeClient, type WorkshopNotice } from './workshopNotices';
// V7 S-42 (P98): a cancelled camp reaches the family inside Parent Plus (never WhatsApp, no push text with child content).
// The notice says only that a camp the child was booked into was cancelled, when, and what to do next.
export const CAMP_CANCELLED_TITLE = 'Camp cancelled';
export function WorkshopNotices({ client, links, childName, timezone }: { client: NoticeClient | null | undefined; links: Pick<CoachLink, 'academy_id' | 'student_id' | 'active' | 'academy_name'>[]; childName: string; timezone?: string | null }) {
  const [rows, setRows] = useState<WorkshopNotice[]>([]), [failed, setFailed] = useState(false), [reload, setReload] = useState(0);
  const key = links.filter(l => l.active).map(l => `${l.academy_id}:${l.student_id}`).sort().join(',');
  useEffect(() => { let on = true; setFailed(false); void loadWorkshopNotices(client, links).then(r => { if (on) setRows(r); }).catch(() => { if (on) { setRows([]); setFailed(true); } }); return () => { on = false; }; }, [client, key, reload]);
  const day = (iso: string) => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: timezone || 'Asia/Kolkata', day: 'numeric', month: 'short' }).format(new Date(iso)); } catch { return iso.slice(0, 10); } };
  if (failed) return <View style={s.card}><Text accessibilityRole="alert" style={s.muted}>Camp notices could not be loaded. Check the connection and try again.</Text><Pressable accessibilityRole="button" onPress={() => setReload(n => n + 1)} style={s.btn}><Text style={s.label}>Try again</Text></Pressable></View>;
  if (!rows.length) return null;
  return <>{rows.map(n => <View key={n.id} style={s.card}>
    <Text style={s.title}>{CAMP_CANCELLED_TITLE}</Text>
    <Text style={s.muted}>{n.academy_name} cancelled a camp {childName} was booked into. Notice from {day(n.created_at)}.</Text>
    <Text style={s.muted}>Message your coach in Parent Plus about any fee you already paid.</Text>
  </View>)}</>;
}
const s = StyleSheet.create({ card: { borderWidth: 1, borderColor: c.border, borderRadius: 18, padding: 14, gap: 6, backgroundColor: c.surface }, title: { fontSize: 15, fontWeight: '800', color: c.text }, muted: { fontSize: 13, lineHeight: 20, color: c.muted }, btn: { minHeight: 44, paddingHorizontal: 14, justifyContent: 'center', alignSelf: 'flex-start', borderRadius: 14, borderWidth: 1, borderColor: c.border }, label: { fontSize: 13.5, fontWeight: '800', color: c.text } });
