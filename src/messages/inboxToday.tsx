import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { loadInbox, nextAction, todayItems, type InboxRow } from './inbox';
import type { RpcLike } from './rules';

// DEF-B3: the coach's Today card for parent messages. Self-contained: the controller only mounts it and routes onOpen(link, student).
// No session means no call (the founder's console showed a 401 loop from the signed-out screen); a rejected session is never retried.
type InboxState = { rows: InboxRow[] } | { error: string; unauthorized?: boolean } | null;
export function useCoachInbox(client: RpcLike | null | undefined, refreshKey?: unknown, signedIn = true) {
  const [state, setState] = useState<InboxState>(null);
  const load = useCallback(async () => {
    if (!signedIn) { setState({ error: 'Sign in to see your messages.', unauthorized: true }); return; }
    const r = await loadInbox(client, 'coach'); setState(r.ok ? { rows: r.rows } : { error: r.reason, unauthorized: r.unauthorized });
  }, [client, signedIn]);
  useEffect(() => { setState(null); void load(); }, [load, refreshKey]);
  return { state, reload: load };
}

export function CoachMessagesToday({ client = supabase as unknown as RpcLike | null, onOpen, limit = 3, refreshKey, signedIn = true, onSignIn }: { client?: RpcLike | null; onOpen: (link: string, student: string) => void; limit?: number; refreshKey?: unknown; signedIn?: boolean; onSignIn?: () => void }) {
  const { state, reload } = useCoachInbox(client, refreshKey, signedIn);
  if (!state) return <View style={s.card}><Text style={s.small}>Loading messages…</Text></View>;
  if ('error' in state && state.unauthorized) return <View style={s.card}><Text accessibilityRole="alert" style={s.small}>{state.error}</Text>{!!onSignIn && <Pressable accessibilityRole="button" accessibilityLabel="Sign in" onPress={onSignIn} style={s.btn}><Text style={s.bold}>Sign in</Text></Pressable>}</View>;
  if ('error' in state) return <View style={s.card}><Text accessibilityRole="alert" style={s.err}>{state.error}</Text><Pressable accessibilityRole="button" accessibilityLabel="Try again" onPress={() => { void reload(); }} style={s.btn}><Text style={s.btnText}>Try again</Text></Pressable></View>;
  const t = todayItems(state.rows, limit);
  if (!t.unread) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Messages</Text><Text style={s.small}>No new messages from families.</Text></View>;
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>{t.unread} unread {t.unread === 1 ? 'message' : 'messages'} from families</Text>
    {t.items.map(r => <Pressable key={r.link_id} accessibilityRole="button" accessibilityLabel={`Open messages from ${r.student_name}'s family`} onPress={() => onOpen(r.link_id, r.student_id)} style={s.item}>
      <Text style={s.bold}>{r.student_name}</Text>
      {!!r.last_body && <Text style={s.small} numberOfLines={2}>{r.last_body}</Text>}
      <Text style={s.action}>{nextAction(r)}</Text>
    </Pressable>)}
    {t.more > 0 && <Text style={s.small}>and {t.more} more</Text>}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700' }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#FFB4AB' }, action: { color: c.text, fontWeight: '700', marginTop: 4 }, item: { borderTopWidth: 1, borderTopColor: '#0002', paddingVertical: 10, marginTop: 6 }, btn: { borderWidth: 1, borderColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.text, fontWeight: '700' } });
