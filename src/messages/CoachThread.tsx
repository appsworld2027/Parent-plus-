import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { MessageThread } from './MessageThread';
import { SignInNote } from './SignInNote';
import { isUnauthorized } from './inbox';

// Coach side: finds the active parent link for one student and shows its thread. No link, no thread.
type Client = { rpc: any; from: (t: string) => any };
export function CoachThread({ academy, student, name, timezone, client = supabase as unknown as Client | null, onSignIn }: { academy: string; student: string; name: string; timezone: string; client?: Client | null; onSignIn?: () => void }) {
  const [link, setLink] = useState<{ id: string; active: boolean } | null | undefined>(undefined), [failed, setFailed] = useState(false), [signedOut, setSignedOut] = useState(false);
  const load = useCallback(async () => {
    if (!client) { setSignedOut(true); return; }
    try { const r = await client.from('parent_coach_links').select('id,active').eq('academy_id', academy).eq('student_id', student).order('linked_at', { ascending: false }).limit(1).maybeSingle(); if (r.error) { if (isUnauthorized(r)) { setSignedOut(true); return; } throw r.error; } setLink(r.data?.id ? { id: r.data.id, active: r.data.active !== false } : null); setFailed(false); setSignedOut(false); } catch { setFailed(true); }
  }, [academy, client, student]);
  useEffect(() => { setLink(undefined); void load(); }, [load]);
  if (signedOut) return <View style={s.card}><SignInNote onSignIn={onSignIn} color={c.text} /></View>;
  if (failed) return <View style={s.card}><Text accessibilityRole="alert" style={s.err}>Messages could not be loaded. Nothing was changed.</Text><Pressable accessibilityRole="button" accessibilityLabel="Try again" onPress={() => { void load(); }} style={s.btn}><Text style={s.btnText}>Try again</Text></Pressable></View>;
  if (link === undefined) return null;
  if (link === null) return <View style={s.card}><Text style={s.title}>Messages</Text><Text style={s.small}>{name}'s family is not connected yet. Messages start after a parent connects and you approve.</Text></View>;
  return <MessageThread link={link.id} onSignIn={onSignIn} ended={!link.active} role="coach" otherName={`${name}'s family`} timezone={timezone} client={client as never} />;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E' }, btn: { borderWidth: 1, borderColor: c.text, borderRadius: 12, padding: 10, marginTop: 8, alignItems: 'center' }, btnText: { color: c.text, fontWeight: '700' } });
