import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { coachColors as c } from '../ui/coachTheme';
import { supabase } from '../auth/client';
import { loadStaffBatches } from '../staff/staffBatches';

import { notifyFamilies } from './pushNotify';
import { announcementLimit, announcementProblem } from './announcementRules';
import { loadAudience, type Audience } from '../messages/announcementService';
import { sayWhyNot } from '../shared/nameAnswers';
import { isOnline } from '../ui/useOnline';
type Batch = { id: string; name: string };
// S-39: the server refuses the same text to the same class on the same day (23505, HTTP 409); that is not a failure to retry.
export const ALREADY_SENT = 'This announcement was already sent.';
export const OFFLINE_NOTHING_SENT = 'You are offline. Nothing was sent.';
export const POST_FAILED = 'Could not post. Your text is kept. Retry failed only: families already told are never sent it twice.';
export function announceFailure(error: unknown): string {
  const e = (error && typeof error === 'object' ? error : {}) as { code?: unknown; status?: unknown };
  return String(e.code ?? '') === '23505' || Number(e.status) === 409 ? ALREADY_SENT : POST_FAILED;
}

// One announcement to one batch's linked families (CA-01..05).
export function CoachAnnounce({ academyId }: { academyId: string }) {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [batch, setBatch] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [aud, setAud] = useState<Audience | null>(null);
  // S-39: before posting, the coach sees how many connected guardians will be told and which children will not receive it.
  useEffect(() => { setAud(null); if (!batch || !supabase) return; let on = true; void loadAudience(supabase as never, batch).then(r => { if (on && r.ok) setAud(r.audience); }); return () => { on = false; }; }, [batch]);
  useEffect(() => {
    let active = true;
    (async () => {
      if (!supabase) return;
      // P121: a Coach reads names through staff_batch_list (assigned, live batches); owner and admin keep the table read. A refusal shows no picker.
      const coach = await loadStaffBatches(academyId).catch(() => undefined); if (coach === undefined) return;
      const r = coach ? { data: coach.slice(0, 50), error: null } : await supabase.from('batches').select('id,name').eq('academy_id', academyId).is('archived_at', null).order('name').limit(50);
      if (active && !r.error) { const list = (r.data ?? []) as Batch[]; setBatches(list); setBatch(list[0]?.id ?? null); }
    })();
    return () => { active = false; };
  }, [academyId]);
  if (!batches.length) return null;
  async function post() {
    const problem = announcementProblem(text);
    if (problem) { setNote(problem); return; }
    if (!supabase || !batch || busy) return;
    if (!isOnline(typeof navigator === 'undefined' ? undefined : navigator)) { setNote(OFFLINE_NOTHING_SENT); return; }
    setBusy(true); setNote(null);
    try {
      const r = await supabase.rpc('post_batch_announcement', { target_batch: batch, message: text.trim() });
      if (r.error) throw r.error;
      void notifyFamilies(batch, text.trim());
      setNote(`Posted to ${batches.find(b => b.id === batch)?.name ?? 'batch'}.`); setText('');
    } catch (failure) { setNote((await sayWhyNot(supabase as never, failure, { batch, student: null }, text.trim())) ?? announceFailure(failure)); }
    setBusy(false);
  }
  return <View style={s.card}>
    <Text style={s.title}>Announce to a batch</Text>
    <View style={s.row}>{batches.map(b => <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`Batch ${b.name}`} accessibilityState={{ selected: batch === b.id }} onPress={() => setBatch(b.id)} style={[s.chip, batch === b.id && s.chipOn]}><Text style={s.chipText}>{b.name}</Text></Pressable>)}</View>
    {!!aud && aud.children.length > 0 && <Text style={s.note}>{aud.recipients === 1 ? '1 connected guardian' : `${aud.recipients} connected guardians`}{aud.unconnected.length > 0 ? ` · ${aud.unconnected.length} ${aud.unconnected.length === 1 ? 'child has no connected parent and will not receive it' : 'children have no connected parent and will not receive it'}: ${aud.unconnected.map(u => u.name).join(', ')}` : ''}</Text>}
    <TextInput accessibilityLabel="Announcement message" value={text} onChangeText={setText} multiline maxLength={announcementLimit + 50} placeholder="One message for every family in this batch" style={s.input} />
    <Pressable accessibilityRole="button" accessibilityLabel="Post announcement" disabled={busy} onPress={() => { void post(); }} style={[s.post, busy && { opacity: 0.6 }]}><Text style={s.postText}>Post</Text></Pressable>
    {note ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={s.note}>{note}</Text> : null}
  </View>;
}
const s = StyleSheet.create({
  card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginBottom: 12 },
  title: { color: c.text, fontWeight: '700', marginBottom: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  chip: { paddingVertical: 8, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.dim },
  chipOn: { borderColor: c.text },
  chipText: { color: c.text },
  input: { color: c.text, borderWidth: 1, borderColor: c.dim, borderRadius: 12, padding: 10, minHeight: 64 },
  post: { marginTop: 10, alignSelf: 'flex-start', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 12, borderWidth: 1, borderColor: c.text },
  postText: { color: c.text, fontWeight: '700' },
  note: { color: c.text, marginTop: 8 },
});
