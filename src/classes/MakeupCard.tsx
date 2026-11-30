import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '../ui/Typography';
import { prototypeColors as c } from '../ui/prototypeTheme';
import { supabase } from '../auth/client';
import { whatsappLink } from '../observations/whatsapp';
import { localParts } from './model';
import { MAX_CANDIDATES, WINDOW_DAYS, checkMakeupTime, completeMakeupOffer, makeupCandidates, makeupText, offerMakeup, replyMakeup, type Member, type MakeupOffer, type RpcLike } from './makeup';

// Make-up classes for one batch (G3). Private to the coach. A make-up never changes attendance or the original class.
type Client = RpcLike & { from: (t: string) => any };
const Btn = ({ label, onPress, disabled, soft }: { label: string; onPress: () => void; disabled?: boolean; soft?: boolean }) =>
  <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress} style={[s.btn, soft && s.soft, disabled && { opacity: 0.6 }]}><Text style={soft ? s.softText : s.btnText}>{label}</Text></Pressable>;
const STATUS: Record<MakeupOffer['status'], string> = { offered: 'Offered', accepted: 'Family said yes', declined: 'Family said no', completed: 'Done' };
type Data = { sessions: { id: string; starts_at: string; status: string }[]; attendance: { session_id: string; student_id: string; status: string }[]; offers: MakeupOffer[] };
export function MakeupCard({ academy, academyName, batch, batchName, timezone, members, client = supabase as unknown as Client | null }: { academy: string; academyName: string; batch: string; batchName: string; timezone: string; members: Member[]; client?: Client | null }) {
  const [data, setData] = useState<Data | null>(null), [loadFailed, setLoadFailed] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [notice, setNotice] = useState(''), [timeBy, setTimeBy] = useState<Record<string, string>>({});
  const lock = useRef(false);
  const load = useCallback(async () => {
    if (!client) { setLoadFailed(true); return; }
    try {
      const from = new Date(Date.now() - WINDOW_DAYS * 86_400_000).toISOString();
      const ses = await client.from('class_sessions').select('id,starts_at,status').eq('academy_id', academy).eq('batch_id', batch).gte('starts_at', from).order('starts_at', { ascending: false }).limit(300); if (ses.error) throw ses.error;
      const ids = ((ses.data ?? []) as { id: string }[]).map(x => x.id);
      const [att, off] = await Promise.all([ids.length ? client.from('attendance').select('session_id,student_id,status').eq('academy_id', academy).eq('batch_id', batch).eq('status', 'excused').in('session_id', ids).limit(2000) : Promise.resolve({ data: [], error: null }), client.from('makeup_offers').select('id,student_id,original_session_id,reason,proposed_time,status').eq('academy_id', academy).eq('batch_id', batch).order('created_at', { ascending: false }).limit(200)]);
      if (att.error || off.error) throw att.error ?? off.error;
      setData({ sessions: ses.data ?? [], attendance: att.data ?? [], offers: off.data ?? [] }); setLoadFailed(false);
    } catch { setLoadFailed(true); }
  }, [academy, batch, client]);
  useEffect(() => { setData(null); setError(''); setNotice(''); setTimeBy({}); void load(); }, [load]);
  async function act(run: () => Promise<{ ok: true } | { ok: false; reason: string }>, done: string, after?: () => void) {
    if (busy || lock.current) return; lock.current = true; setBusy(true); setError('');
    const r = await run(); if (r.ok) { setNotice(done); after?.(); } else setError(r.reason);
    await load(); lock.current = false; setBusy(false);
  }
  const name = (id: string) => members.find(m => m.id === id)?.name ?? 'Student';
  const day = (iso: string) => localParts(iso, timezone).date;
  const wa = (phone: string | null, label: string, t: string) => { const l = phone ? whatsappLink(phone, t) : null; return l ? <Btn label={label} soft onPress={() => { void Linking.openURL(l); }} /> : null; };
  if (loadFailed) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Make-up classes</Text><Text accessibilityRole="alert" style={s.err}>Make-up classes could not be loaded. Nothing was changed.</Text><Btn label="Try again" soft onPress={() => { void load(); }} /></View>;
  if (!data) return <View style={s.card}><Text accessibilityRole="header" style={s.title}>Make-up classes</Text><Text style={s.small}>Loading…</Text></View>;
  const all = makeupCandidates(data.sessions, data.attendance, members, data.offers, new Date(), timezone, MAX_CANDIDATES + 1), cands = all.slice(0, MAX_CANDIDATES), sessionDate = (id: string) => { const x = data.sessions.find(q => q.id === id); return x ? day(x.starts_at) : ''; };
  return <View style={s.card}>
    <Text accessibilityRole="header" style={s.title}>Make-up classes</Text>
    <Text style={s.small}>Private to you. A make-up does not change attendance or the class that was missed.</Text>
    {!!notice && <Text accessibilityRole="alert" style={s.small}>{notice}</Text>}
    {!!error && <Text accessibilityRole="alert" style={s.err}>{error}</Text>}
    {!cands.length && !data.offers.length && <Text style={s.small}>No missed classes to make up.</Text>}
    {all.length > MAX_CANDIDATES && <Text style={s.small}>Showing the newest {MAX_CANDIDATES} missed classes. Offer some, then the rest will appear.</Text>}
    {cands.map(k => { const d = day(k.startsAt), key = `${k.sessionId}|${k.student.id}`; return <View key={key} style={s.row}>
      <Text style={s.bold}>{k.student.name} · {k.reason === 'excused' ? 'excused' : 'class cancelled'} · {d}</Text>
      <TextInput accessibilityLabel={`Make-up time for ${k.student.name} on ${d}`} value={timeBy[key] ?? ''} onChangeText={v => setTimeBy(m => ({ ...m, [key]: v.slice(0, 120) }))} placeholder="Make-up day and time, e.g. Saturday 4 pm" style={s.input} />
      <Btn label={`Offer make-up to ${k.student.name} for ${d}`} disabled={busy} onPress={() => { const t = timeBy[key] ?? ''; const bad = checkMakeupTime(t); if (bad) { setError(bad); return; } void act(() => offerMakeup(client, k.sessionId, k.student.id, t), `Make-up offered to ${k.student.name}. Send the message, then log the reply.`, () => setTimeBy(m => ({ ...m, [key]: '' }))); }} />
    </View>; })}
    {data.offers.map(o => { const m = members.find(x => x.id === o.student_id), n = name(o.student_id), d = sessionDate(o.original_session_id); return <View key={o.id} style={s.row}>
      <Text style={s.bold}>{n} · {STATUS[o.status]}</Text><Text style={s.small}>{o.proposed_time}{d ? ` (for ${d})` : ''}</Text>
      {o.status === 'offered' && <View>{wa(m?.phone ?? null, `Send make-up offer to ${n} on WhatsApp`, makeupText({ academy: academyName, batch: batchName, child: n, missed: d || 'the missed class', time: o.proposed_time }))}
        <Btn label={`Family said yes to make-up for ${n}`} soft disabled={busy} onPress={() => { void act(() => replyMakeup(client, o.id, 'accepted'), `${n}'s family said yes.`); }} />
        <Btn label={`Family said no to make-up for ${n}`} soft disabled={busy} onPress={() => { void act(() => replyMakeup(client, o.id, 'declined'), `${n}'s family said no. The offer is closed.`); }} /></View>}
      {o.status === 'accepted' && <Btn label={`Make-up done for ${n}`} disabled={busy} onPress={() => { void act(() => completeMakeupOffer(client, o.id), `Make-up marked done for ${n}.`); }} />}
    </View>; })}
  </View>;
}
const s = StyleSheet.create({ card: { backgroundColor: c.surface, borderRadius: 16, padding: 16, marginTop: 12 }, title: { color: c.text, fontWeight: '700', fontSize: 18 }, bold: { color: c.text, fontWeight: '700' }, small: { color: c.text, opacity: 0.7, marginTop: 4 }, err: { color: '#B3261E', marginTop: 8 }, row: { marginTop: 10 },
  input: { borderWidth: 1, borderColor: '#999', borderRadius: 10, padding: 10, marginTop: 6, color: c.text }, btn: { backgroundColor: c.text, borderRadius: 12, padding: 12, marginTop: 8, alignItems: 'center' }, btnText: { color: c.surface, fontWeight: '700' }, soft: { backgroundColor: 'transparent', borderWidth: 1, borderColor: c.text }, softText: { color: c.text, fontWeight: '700' } });
